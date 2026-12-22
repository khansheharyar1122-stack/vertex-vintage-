import "server-only";
import { randomInt } from "node:crypto";
import type {
  DocumentReference,
  DocumentSnapshot,
  Transaction,
} from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { applyCoupon, shippingCost } from "@/lib/pricing";
import { formatGBP } from "@/lib/format";
import { HOLD_MINUTES, MAX_COD_ITEMS } from "@/lib/site";
import { effectiveStock } from "@/lib/stock";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import type {
  Address,
  CartLine,
  Coupon,
  Customer,
  Fulfilment,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  StockStatus,
  StoreSettings,
} from "@/types";

/*
 * Inventory and order state. Every change here is one Firestore transaction.
 *
 * The rule that stops a piece being sold twice: `holds/{productId}` names the
 * one order that owns it. An order may only move a product it owns, and a hold
 * can only be created while the product is available. Two checkouts racing for
 * the same piece touch the same two documents, so Firestore commits one and
 * retries the other, which then sees the hold and fails.
 */

/** An error whose message is safe to show to a shopper or admin. */
export class OrderError extends Error {
  constructor(
    message: string,
    public code:
      | "unavailable"
      | "price_changed"
      | "invalid"
      | "not_found"
      | "conflict" = "invalid",
    public productIds: string[] = []
  ) {
    super(message);
  }
}

interface Hold {
  orderId: string;
  reservedUntil: string | null;
}

/** Stored order. `paidPence` is what the provider says was actually taken. */
export type StoredOrder = Order & { paidPence: number };

const db = () => getAdminDb();
const orderRef = (id: string) => db().collection("orders").doc(id);
const productRef = (id: string) => db().collection("products").doc(id);
const holdRef = (id: string) => db().collection("holds").doc(id);
const couponRef = (code: string) => db().collection("coupons").doc(code);

const iso = (ms = Date.now()) => new Date(ms).toISOString();
const event = (type: string, note = ""): OrderEvent => ({ at: iso(), type, note });

// No 0/O/1/I: customers read these out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newOrderNumber = () =>
  "VV-" + Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

function requireOrder(snap: DocumentSnapshot): StoredOrder {
  if (!snap.exists) throw new OrderError("That order doesn't exist.", "not_found");
  return { ...(snap.data() as StoredOrder), id: snap.id };
}

export async function getOrder(id: string): Promise<StoredOrder | null> {
  const snap = await orderRef(id).get();
  return snap.exists ? requireOrder(snap) : null;
}

interface OwnedItem {
  productId: string;
  product: DocumentSnapshot;
  hold: Hold | undefined;
}

async function readItems(tx: Transaction, ids: string[]): Promise<OwnedItem[]> {
  const refs: DocumentReference[] = [...ids.map(productRef), ...ids.map(holdRef)];
  const snaps = await tx.getAll(...refs);
  return ids.map((productId, i) => ({
    productId,
    product: snaps[i],
    hold: snaps[ids.length + i].data() as Hold | undefined,
  }));
}

/** Items this order still owns. Anything else belongs to another order by now. */
const ownedBy = (orderId: string, items: OwnedItem[]) =>
  items.filter((i) => i.hold?.orderId === orderId && i.product.exists);

function releaseItems(
  tx: Transaction,
  orderId: string,
  items: OwnedItem[],
  extra: Partial<Product> = {}
) {
  for (const i of ownedBy(orderId, items)) {
    tx.update(i.product.ref, {
      stockStatus: "available" satisfies StockStatus,
      reservedUntil: null,
      updatedAt: iso(),
      ...extra,
    });
    tx.delete(holdRef(i.productId));
  }
}

function setStock(tx: Transaction, orderId: string, items: OwnedItem[], stockStatus: StockStatus) {
  for (const i of ownedBy(orderId, items)) {
    tx.update(i.product.ref, { stockStatus, reservedUntil: null, updatedAt: iso() });
    tx.set(holdRef(i.productId), { orderId, reservedUntil: null } satisfies Hold);
  }
}

async function readCoupon(tx: Transaction, code: string | null) {
  if (!code) return null;
  const snap = await tx.get(couponRef(code));
  return snap.exists ? (snap.data() as Coupon) : null;
}

function giveBackCoupon(tx: Transaction, order: StoredOrder, coupon: Coupon | null) {
  if (order.couponCode && coupon)
    tx.update(couponRef(order.couponCode), { timesUsed: Math.max(0, coupon.timesUsed - 1) });
}

// ---------------------------------------------------------------------------

/** Orders whose lapsed holds are still sitting on any of these pieces. */
export async function findLapsedHolders(productIds: string[]): Promise<string[]> {
  if (!productIds.length) return [];
  const holds = await db().getAll(...productIds.map(holdRef));
  const now = iso();
  return Array.from(
    new Set(
      holds
        .map((h) => h.data() as Hold | undefined)
        .filter((h): h is Hold => Boolean(h?.reservedUntil && h.reservedUntil <= now))
        .map((h) => h.orderId)
    )
  );
}

export interface NewOrder {
  productIds: string[];
  customer: Customer;
  shippingAddress: Address;
  shippingMethodId: string;
  paymentMethod: PaymentMethod;
  couponCode: string | null;
  expectedTotalPence: number;
  customerId: string | null;
}

/**
 * Prices the bag from Firestore, takes the pieces off sale and writes the
 * order, all or nothing. Card and PayPal orders start as `pending_payment`
 * with a timed hold. Cash on delivery is confirmed at once and stays unpaid.
 */
export async function createOrder(input: NewOrder): Promise<StoredOrder> {
  const ref = db().collection("orders").doc();

  return db().runTransaction(async (tx) => {
    const items = await readItems(tx, input.productIds);
    const settingsSnap = await tx.get(db().collection("settings").doc("store"));
    const coupon = await readCoupon(tx, input.couponCode);
    const settings: StoreSettings = { ...DEFAULT_SETTINGS, ...settingsSnap.data() };

    const gone = items.filter((i) => {
      const p = i.product.data() as Product | undefined;
      return !p || p.publication !== "published" || i.hold || effectiveStock(p) !== "available";
    });
    if (gone.length) {
      const names = gone.map((i) => (i.product.data() as Product | undefined)?.title ?? "A piece");
      throw new OrderError(
        `${names.join(", ")} ${gone.length > 1 ? "are" : "is"} no longer available. Someone else got there first.`,
        "unavailable",
        gone.map((i) => i.productId)
      );
    }

    const lines: CartLine[] = items.map((i) => {
      const p = i.product.data() as Product;
      return {
        productId: i.productId,
        slug: p.slug,
        sku: p.sku,
        title: p.title,
        image: p.images[0]?.url ?? "",
        sizeLabel: p.sizeLabel,
        condition: p.condition,
        pricePence: p.pricePence,
      };
    });

    const method = settings.shippingMethods.find((m) => m.id === input.shippingMethodId && m.active);
    if (!method) throw new OrderError("That delivery option isn't available. Choose another.");

    const subtotalPence = lines.reduce((sum, l) => sum + l.pricePence, 0);
    let discountPence = 0;
    if (input.couponCode) {
      const check = applyCoupon(coupon, subtotalPence);
      if (!check.ok) throw new OrderError("That promo code can't be used on this order.");
      discountPence = check.discountPence;
    }
    const shippingPence = shippingCost(method, subtotalPence - discountPence, settings);
    const totalPence = subtotalPence - discountPence + shippingPence;

    if (totalPence !== input.expectedTotalPence)
      throw new OrderError(
        "A price or delivery charge changed while you were checking out. Review the new total and try again.",
        "price_changed"
      );

    const isCod = input.paymentMethod === "cod";
    if (isCod && !settings.codEnabled)
      throw new OrderError("Cash on delivery isn't available right now.");
    if (isCod && items.length > MAX_COD_ITEMS)
      throw new OrderError(`Cash on delivery is for up to ${MAX_COD_ITEMS} pieces. Choose another way to pay.`);
    if (isCod && settings.codMaxPence != null && totalPence > settings.codMaxPence)
      throw new OrderError("This order is over the cash on delivery limit. Choose another way to pay.");
    if (!isCod && totalPence < 100)
      throw new OrderError("This total is too low to pay online.");

    const now = iso();
    const reservedUntil = isCod ? null : iso(Date.now() + HOLD_MINUTES * 60_000);
    const order: StoredOrder = {
      id: ref.id,
      orderNumber: newOrderNumber(),
      customerId: input.customerId,
      customer: input.customer,
      shippingAddress: input.shippingAddress,
      items: lines,
      productIds: input.productIds,
      subtotalPence,
      discountPence,
      couponCode: input.couponCode,
      shippingPence,
      shippingMethod: { id: method.id, name: method.name, estimate: method.estimate },
      totalPence,
      paidPence: 0,
      refundedPence: 0,
      paymentMethod: input.paymentMethod,
      paymentStatus: "unpaid",
      paymentRef: null,
      providerSessionId: null,
      status: isCod ? "confirmed" : "pending_payment",
      reservedUntil,
      fulfilment: {
        courier: "",
        trackingNumber: "",
        trackingUrl: "",
        dispatchedAt: null,
        deliveredAt: null,
      },
      events: [event(isCod ? "confirmed" : "created", isCod ? "Cash on delivery" : "Awaiting payment")],
      createdAt: now,
      updatedAt: now,
    };

    tx.create(ref, order);
    for (const i of items) {
      tx.update(i.product.ref, {
        stockStatus: (isCod ? "sold" : "reserved") satisfies StockStatus,
        reservedUntil,
        updatedAt: now,
      });
      tx.create(holdRef(i.productId), { orderId: ref.id, reservedUntil } satisfies Hold);
    }
    if (coupon && input.couponCode)
      tx.update(couponRef(input.couponCode), { timesUsed: coupon.timesUsed + 1 });
    return order;
  });
}

export async function attachProviderSession(orderId: string, providerSessionId: string) {
  await orderRef(orderId).update({ providerSessionId, updatedAt: iso() });
}

/** Unpaid cash orders already open for this person. */
export async function countOpenCodOrders(customer: Pick<Customer, "email" | "phone">): Promise<number> {
  const open = db()
    .collection("orders")
    .where("paymentMethod", "==", "cod")
    .where("status", "in", ["confirmed", "packing", "dispatched"] satisfies OrderStatus[]);
  const [byEmail, byPhone] = await Promise.all([
    open.where("customer.email", "==", customer.email).limit(1).get(),
    open.where("customer.phone", "==", customer.phone).limit(1).get(),
  ]);
  return byEmail.size + byPhone.size;
}

/**
 * Keeps the pieces off sale while PayPal reviews a payment. Each check that
 * still finds it undecided buys another day.
 */
export async function holdForReview(orderId: string): Promise<{ order: StoredOrder; first: boolean }> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.status !== "pending_payment") return { order, first: false };
    const items = await readItems(tx, order.items.map((i) => i.productId));
    const reservedUntil = iso(Date.now() + 24 * 60 * 60_000);
    for (const i of ownedBy(orderId, items)) {
      tx.update(i.product.ref, { stockStatus: "reserved" satisfies StockStatus, reservedUntil });
      tx.set(holdRef(i.productId), { orderId, reservedUntil } satisfies Hold);
    }
    const first = !order.events.some((e) => e.type === "in_review");
    const patch = {
      paymentStatus: "in_review" satisfies PaymentStatus as PaymentStatus,
      reservedUntil,
      updatedAt: iso(),
      ...(first ? { events: [...order.events, event("in_review", "PayPal is reviewing the payment")] } : {}),
    };
    tx.update(orderRef(orderId), patch);
    return { order: { ...order, ...patch }, first };
  });
}

/**
 * Lets go of an unpaid order's pieces. Does nothing once the order has moved
 * on, or while a PayPal capture is in flight or under review.
 */
export async function releaseOrder(
  orderId: string,
  to: "expired" | "cancelled",
  note: string,
  /** Set only when the provider has said the capture failed. */
  captureFailed = false
): Promise<boolean> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.status !== "pending_payment") return false;
    const inFlight = order.paymentStatus === "processing" || order.paymentStatus === "in_review";
    if (!captureFailed && inFlight && (order.reservedUntil ?? "") > iso()) return false;
    const items = await readItems(tx, order.items.map((i) => i.productId));
    const coupon = await readCoupon(tx, order.couponCode);

    releaseItems(tx, orderId, items);
    giveBackCoupon(tx, order, coupon);
    tx.update(orderRef(orderId), {
      status: to,
      paymentStatus: "failed",
      reservedUntil: null,
      events: [...order.events, event(to, note)],
      updatedAt: iso(),
    });
    return true;
  });
}

/**
 * Called just before asking PayPal for the money. Confirms the order still
 * owns every piece and extends the hold so it can't lapse mid-capture.
 */
export async function beginCapture(orderId: string): Promise<StoredOrder> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.status !== "pending_payment")
      throw new OrderError("This order is no longer waiting for payment.", "conflict");
    const items = await readItems(tx, order.items.map((i) => i.productId));
    if (ownedBy(orderId, items).length !== order.items.length)
      throw new OrderError("Your hold on these pieces ran out.", "unavailable");

    const reservedUntil = iso(Date.now() + 10 * 60_000);
    for (const i of items) {
      tx.update(i.product.ref, { reservedUntil });
      tx.set(holdRef(i.productId), { orderId, reservedUntil } satisfies Hold);
    }
    tx.update(orderRef(orderId), { paymentStatus: "processing", reservedUntil, updatedAt: iso() });
    return { ...order, paymentStatus: "processing", reservedUntil };
  });
}

export type PaidOutcome = "confirmed" | "already_paid" | "refund_needed";

/**
 * Records money the provider has confirmed. Safe to call any number of times.
 * If the hold lapsed first, the order takes the pieces back when they are all
 * still free; otherwise it is cancelled and flagged for a refund, because
 * someone else now owns at least one of them.
 */
export async function markPaid(
  orderId: string,
  payment: { ref: string; amountPence: number; currency: string }
): Promise<{ outcome: PaidOutcome; order: StoredOrder }> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.paymentRef) return { outcome: "already_paid" as const, order };

    const items = await readItems(tx, order.items.map((i) => i.productId));
    const coupon = await readCoupon(tx, order.couponCode);

    const amountOk =
      payment.amountPence === order.totalPence && payment.currency.toUpperCase() === "GBP";
    const lapsed = order.status === "expired" || order.status === "cancelled";
    const canTake = items.every((i) => {
      if (i.hold) return i.hold.orderId === orderId;
      const p = i.product.data() as Product | undefined;
      return p?.publication === "published" && p.stockStatus === "available";
    });
    const ok = amountOk && canTake && (order.status === "pending_payment" || lapsed);

    const patch: Partial<StoredOrder> = {
      paymentRef: payment.ref,
      paidPence: payment.amountPence,
      reservedUntil: null,
      updatedAt: iso(),
      ...(ok
        ? {
            status: "confirmed",
            paymentStatus: "paid",
            events: [...order.events, event("paid", `Payment confirmed by ${order.paymentMethod}`)],
          }
        : {
            status: "cancelled",
            paymentStatus: "refund_pending",
            events: [
              ...order.events,
              event(
                "refund_needed",
                amountOk
                  ? "Paid after the hold ran out and a piece had gone"
                  : `Provider took ${payment.amountPence} ${payment.currency}, expected ${order.totalPence} GBP`
              ),
            ],
          }),
    };

    if (ok) {
      for (const i of items) {
        tx.update(i.product.ref, { stockStatus: "sold", reservedUntil: null, updatedAt: iso() });
        tx.set(holdRef(i.productId), { orderId, reservedUntil: null } satisfies Hold);
      }
      if (lapsed && order.couponCode && coupon)
        tx.update(couponRef(order.couponCode), { timesUsed: coupon.timesUsed + 1 });
    } else {
      releaseItems(tx, orderId, items);
      if (!lapsed) giveBackCoupon(tx, order, coupon);
    }
    tx.update(orderRef(orderId), patch);
    return { outcome: ok ? ("confirmed" as const) : ("refund_needed" as const), order: { ...order, ...patch } };
  });
}

export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: [],
  confirmed: ["packing", "dispatched", "cancelled"],
  packing: ["dispatched", "cancelled"],
  dispatched: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
  expired: [],
};

/** Moves a confirmed order along, taking its pieces' stock status with it. */
export async function advanceOrder(
  orderId: string,
  to: OrderStatus,
  shipping?: Pick<Fulfilment, "courier" | "trackingNumber" | "trackingUrl">
): Promise<StoredOrder> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (!NEXT_STATUSES[order.status].includes(to))
      throw new OrderError(`An order that is ${order.status.replace("_", " ")} can't become ${to}.`, "conflict");
    const items = await readItems(tx, order.items.map((i) => i.productId));
    const coupon = to === "cancelled" ? await readCoupon(tx, order.couponCode) : null;

    const patch: Partial<StoredOrder> = {
      status: to,
      updatedAt: iso(),
      events: [...order.events, event(to, shipping ? `${shipping.courier} ${shipping.trackingNumber}`.trim() : "")],
    };

    if (to === "dispatched") {
      if (!shipping?.courier) throw new OrderError("Enter the courier before dispatching.");
      patch.fulfilment = { ...order.fulfilment, ...shipping, dispatchedAt: iso() };
      setStock(tx, orderId, items, "dispatched");
    } else if (to === "delivered") {
      patch.fulfilment = { ...order.fulfilment, deliveredAt: iso() };
      setStock(tx, orderId, items, "delivered");
    } else if (to === "cancelled") {
      releaseItems(tx, orderId, items);
      giveBackCoupon(tx, order, coupon);
    } else if (to === "returned") {
      // Back in stock but unpublished, so it gets inspected before resale.
      releaseItems(tx, orderId, items, { publication: "draft" });
    }
    if ((to === "cancelled" || to === "returned") && order.paidPence > order.refundedPence)
      patch.paymentStatus = "refund_pending";

    tx.update(orderRef(orderId), patch);
    return { ...order, ...patch };
  });
}

export async function updateTracking(
  orderId: string,
  shipping: Pick<Fulfilment, "courier" | "trackingNumber" | "trackingUrl">
): Promise<StoredOrder> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.status !== "dispatched")
      throw new OrderError("Tracking can only be changed while an order is on its way.", "conflict");
    const patch = {
      fulfilment: { ...order.fulfilment, ...shipping },
      events: [...order.events, event("tracking", `${shipping.courier} ${shipping.trackingNumber}`.trim())],
      updatedAt: iso(),
    };
    tx.update(orderRef(orderId), patch);
    return { ...order, ...patch };
  });
}

/** Cash on delivery stays unpaid until someone confirms the cash came in. */
export async function markCashCollected(orderId: string) {
  await db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.paymentMethod !== "cod" || order.paymentStatus !== "unpaid")
      throw new OrderError("This order isn't waiting for cash.", "conflict");
    if (order.status !== "dispatched" && order.status !== "delivered")
      throw new OrderError("Cash can only be recorded once the order is on its way.", "conflict");
    tx.update(orderRef(orderId), {
      paymentStatus: "paid",
      paidPence: order.totalPence,
      paymentRef: "cash",
      events: [...order.events, event("paid", "Cash collected")],
      updatedAt: iso(),
    });
  });
}

/**
 * Claims the right to send one refund. Two admins refunding at once would
 * otherwise both reach the provider. The same amount again joins the refund
 * already under way (same key, so the provider pays once); a different amount
 * has to wait.
 */
export async function beginRefund(orderId: string, amountPence: number): Promise<{ order: StoredOrder; key: string }> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    const left = order.paidPence - order.refundedPence;
    if (!order.paymentRef || left <= 0) throw new OrderError("There is nothing left to refund.", "conflict");
    if (!Number.isInteger(amountPence) || amountPence <= 0 || amountPence > left)
      throw new OrderError("Enter an amount no larger than what's left to refund.");
    const now = order.refundInFlight;
    if (now) {
      if (now.amountPence === amountPence) return { order, key: now.key };
      throw new OrderError(
        `A refund of ${formatGBP(now.amountPence)} is still being confirmed. Reload in a moment. If it's still here, send ${formatGBP(now.amountPence)} again to finish it. It won't be paid twice.`,
        "conflict"
      );
    }
    const key = `refund_${order.id}_${order.refundedPence}_${randomInt(1e9)}`;
    tx.update(orderRef(orderId), { refundInFlight: { amountPence, key } });
    return { order, key };
  });
}

/** The provider refused, so another refund may be tried. */
export const abandonRefund = (orderId: string) => orderRef(orderId).update({ refundInFlight: null });

/** For a refund that is meant to be less than what was paid. */
export async function closeRefund(orderId: string) {
  await db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.paymentStatus !== "refund_pending" || !order.refundedPence)
      throw new OrderError("Send at least part of the refund first.", "conflict");
    const kept = formatGBP(order.paidPence - order.refundedPence);
    tx.update(orderRef(orderId), {
      paymentStatus: "partially_refunded",
      events: [...order.events, event("refund_closed", `${kept} not refunded`)],
      updatedAt: iso(),
    });
  });
}

/** Notes a dispute opened or closed at the provider. Null closes it. */
export async function recordDispute(orderId: string, dispute: string | null, note: string): Promise<boolean> {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (order.events.some((e) => e.type === "dispute" && e.note === note)) return false;
    tx.update(orderRef(orderId), {
      dispute,
      events: [...order.events, event("dispute", note)],
      updatedAt: iso(),
    });
    return true;
  });
}

/**
 * Records the running total refunded. Taking the larger figure makes our own
 * refund call and the provider's webhook for it land on the same answer. An
 * order refunded in full before it was sent is cancelled in the same step, so
 * it can't be packed by mistake.
 */
export async function recordRefund(orderId: string, refundedPence: number, note: string) {
  return db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    if (refundedPence <= order.refundedPence) return order;
    const total = Math.min(refundedPence, order.paidPence);
    const full = total >= order.paidPence;
    const closed = order.status === "cancelled" || order.status === "returned";
    const cancel = full && (order.status === "confirmed" || order.status === "packing");
    const patch: Partial<StoredOrder> = {
      refundedPence: total,
      refundInFlight: null,
      paymentStatus: full ? "refunded" : closed ? "refund_pending" : "partially_refunded",
      ...(cancel ? { status: "cancelled" as const } : {}),
      events: [
        ...order.events,
        event("refunded", note),
        ...(cancel ? [event("cancelled", "Refunded in full before it was sent")] : []),
      ],
      updatedAt: iso(),
    };
    if (cancel) {
      const items = await readItems(tx, order.items.map((i) => i.productId));
      const coupon = await readCoupon(tx, order.couponCode);
      releaseItems(tx, orderId, items);
      giveBackCoupon(tx, order, coupon);
    }
    tx.update(orderRef(orderId), patch);
    return { ...order, ...patch };
  });
}

/** Notes how an email went, and keeps the list of ones that need another try. */
export async function recordEmail(orderId: string, kind: string, result: "sent" | "skipped" | "failed", note: string) {
  await db().runTransaction(async (tx) => {
    const order = requireOrder(await tx.get(orderRef(orderId)));
    const others = (order.failedEmails ?? []).filter((k) => k !== kind);
    const failedEmails = result === "failed" ? [...others, kind] : others;
    tx.update(orderRef(orderId), {
      failedEmails,
      emailFailed: failedEmails.length > 0,
      events: [...order.events, event(`email_${result}`, note)],
    });
  });
}

export async function listFailedEmails(max = 20): Promise<StoredOrder[]> {
  const snap = await db().collection("orders").where("emailFailed", "==", true).limit(max).get();
  return snap.docs.map(requireOrder);
}

export async function findOrderByPaymentRef(ref: string): Promise<StoredOrder | null> {
  const snap = await db().collection("orders").where("paymentRef", "==", ref).limit(1).get();
  return snap.empty ? null : requireOrder(snap.docs[0]);
}

export async function listLapsedOrders(max = 50): Promise<string[]> {
  const snap = await db()
    .collection("orders")
    .where("status", "==", "pending_payment")
    .where("reservedUntil", "<=", iso())
    .limit(max)
    .get();
  return snap.docs.map((d) => d.id);
}
