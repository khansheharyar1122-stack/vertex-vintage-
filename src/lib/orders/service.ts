import "server-only";
import {
  alertShop,
  notifyCancelled,
  notifyConfirmed,
  notifyInReview,
  notifyPaymentFailed,
  notifyRefunded,
} from "@/lib/email";
import { formatGBP } from "@/lib/format";
import {
  capturePayPal,
  createPayPalOrder,
  isPayPalConfigured,
  lookupPayPalPayment,
  refundPayPal,
} from "@/lib/payments/paypal";
import { ProviderRefusal, type PaymentResult, type ProviderPayment } from "@/lib/payments/shared";
import {
  closeStripeSession,
  createStripeSession,
  isStripeConfigured,
  lookupStripePayment,
  refundStripe,
} from "@/lib/payments/stripe";
import {
  OrderError,
  abandonRefund,
  advanceOrder,
  attachProviderSession,
  beginCapture,
  beginRefund,
  createOrder,
  findLapsedHolders,
  getOrder,
  holdForReview,
  listLapsedOrders,
  markPaid,
  recordRefund,
  releaseOrder,
  type NewOrder,
  type StoredOrder,
} from "./store";

/* Joins the inventory transactions in store.ts to the payment providers and
 * customer emails. */

/** Records confirmed money, then emails the customer or returns it. */
export async function completePayment(orderId: string, payment: ProviderPayment) {
  const { outcome, order } = await markPaid(orderId, payment);
  if (outcome === "confirmed") await notifyConfirmed(order);
  if (outcome === "refund_needed") {
    console.error(`[orders] ${order.orderNumber} was paid but can't be fulfilled; refunding.`);
    await returnMoney(order);
    await notifyCancelled(order);
  }
  return outcome;
}

/** Sends back everything still held for a closed order. On failure the order
 * stays `refund_pending`, which the admin dashboard shows. */
async function returnMoney(order: StoredOrder): Promise<boolean> {
  try {
    await refundOrder(order.id, order.paidPence - order.refundedPence, { email: false });
    return true;
  } catch (err) {
    console.error(`[orders] automatic refund failed for ${order.orderNumber}:`, err);
    await alertShop(order, "The refund didn't go through. Send it from the order page.");
    return false;
  }
}

/** Cancels an order that hasn't been sent, returning any payment. */
export async function cancelOrder(orderId: string): Promise<{ refundFailed: boolean }> {
  const order = await advanceOrder(orderId, "cancelled");
  const owed = order.paidPence > order.refundedPence && order.paymentMethod !== "cod";
  const refundFailed = owed && !(await returnMoney(order));
  await notifyCancelled(order);
  return { refundFailed };
}

/**
 * Finishes an unpaid order one way or the other: completes it if the provider
 * says it was paid, otherwise closes it and puts the pieces back on sale. If
 * the provider can't be reached this throws and the hold stays, because letting
 * go blind could sell a paid-for piece twice.
 */
export async function settleOrder(
  orderId: string,
  to: "expired" | "cancelled",
  note: string
): Promise<"paid" | "released" | "in_review" | "unchanged"> {
  const order = await getOrder(orderId);
  if (!order || order.status !== "pending_payment") return "unchanged";

  let payment: PaymentResult = null;
  // PayPal only takes money when we capture, so only a started capture matters.
  const captured = order.paymentStatus === "processing" || order.paymentStatus === "in_review";
  if (order.providerSessionId && (order.paymentMethod === "stripe" || captured)) {
    if (!(order.paymentMethod === "stripe" ? isStripeConfigured() : isPayPalConfigured()))
      throw new Error(`Can't check ${order.orderNumber}: ${order.paymentMethod} isn't set up.`);
    payment =
      order.paymentMethod === "stripe"
        ? await closeStripeSession(order.providerSessionId)
        : await lookupPayPalPayment(order.providerSessionId);
  }
  if (payment === "pending") {
    await review(orderId);
    return "in_review";
  }
  if (payment) {
    await completePayment(orderId, payment);
    return "paid";
  }
  // An answer of "no" to a payment under review is final.
  const refused = order.paymentStatus === "in_review";
  const released = await releaseOrder(orderId, to, refused ? "PayPal declined the payment" : note, refused);
  if (released && refused) await notifyPaymentFailed(order);
  return released ? "released" : "unchanged";
}

async function review(orderId: string) {
  const { order, first } = await holdForReview(orderId);
  if (first) await notifyInReview(order);
}

async function settleAll(ids: string[]) {
  const results = await Promise.allSettled(
    ids.map((id) => settleOrder(id, "expired", "Payment wasn't completed in time"))
  );
  for (const r of results)
    if (r.status === "rejected") console.error("[orders] could not settle a lapsed order:", r.reason);
  return results.filter((r) => r.status === "fulfilled" && r.value === "released").length;
}

export const releaseLapsedOrders = async () => settleAll(await listLapsedOrders());

/** Creates the order and, for card or PayPal, the page to pay on. */
export async function startCheckout(
  input: NewOrder
): Promise<{ order: StoredOrder; redirectUrl: string | null }> {
  await settleAll(await findLapsedHolders(input.productIds));
  const order = await createOrder(input);

  if (order.paymentMethod === "cod") {
    await notifyConfirmed(order);
    return { order, redirectUrl: null };
  }
  let session: { id: string; url: string } | undefined;
  try {
    session =
      order.paymentMethod === "stripe"
        ? await createStripeSession(order)
        : await createPayPalOrder(order);
    await attachProviderSession(order.id, session.id);
    return { order, redirectUrl: session.url };
  } catch (err) {
    console.error(`[orders] ${order.paymentMethod} session failed for ${order.orderNumber}:`, err);
    // The page exists but we couldn't save it: close it so nobody can pay there.
    if (session && order.paymentMethod === "stripe")
      await closeStripeSession(session.id).catch((e) => console.error("[orders] could not close it:", e));
    await releaseOrder(order.id, "cancelled", "The payment page couldn't be opened");
    throw new OrderError("We couldn't open the payment page. Nothing was charged. Try again, or pay another way.");
  }
}

/** Captures an approved PayPal order. */
export async function finishPayPal(orderId: string): Promise<"paid" | "in_review" | "declined"> {
  const current = await getOrder(orderId);
  if (!current?.providerSessionId || current.paymentMethod !== "paypal")
    throw new OrderError("That order doesn't exist.", "not_found");
  if (current.paymentRef) return "paid";
  if (current.paymentStatus === "in_review") return settleReview(orderId);

  const order = await beginCapture(orderId);
  const payment = await capturePayPal(order.providerSessionId!, orderId);
  if (payment === "pending") {
    await review(orderId);
    return "in_review";
  }
  if (!payment) {
    await releaseOrder(orderId, "cancelled", "PayPal declined the payment", true);
    return "declined";
  }
  await completePayment(orderId, payment);
  return "paid";
}

/** Asks PayPal again about a payment it was reviewing. */
export async function settleReview(orderId: string): Promise<"paid" | "in_review" | "declined"> {
  const result = await settleOrder(orderId, "cancelled", "PayPal declined the payment");
  return result === "released" || result === "unchanged"
    ? (await getOrder(orderId))?.paymentRef
      ? "paid"
      : "declined"
    : result;
}

/** Asks Stripe directly, for when a shopper returns before the webhook lands. */
export async function syncStripe(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (order?.status !== "pending_payment" || order.paymentMethod !== "stripe" || !order.providerSessionId) return;
  const payment = await lookupStripePayment(order.providerSessionId);
  if (payment) await completePayment(orderId, payment);
}

export async function refundOrder(
  orderId: string,
  amountPence: number,
  { email = true } = {}
): Promise<StoredOrder> {
  const { order, key } = await beginRefund(orderId, amountPence);
  try {
    if (order.paymentMethod === "stripe") await refundStripe(order.paymentRef!, amountPence, key);
    if (order.paymentMethod === "paypal") await refundPayPal(order.paymentRef!, amountPence, key);
  } catch (err) {
    // A clear "no" frees the order for another try. After a timeout the refund
    // may have happened, so the claim stays and only a repeat can finish it.
    if (err instanceof ProviderRefusal) await abandonRefund(orderId);
    throw err;
  }

  const updated = await recordRefund(
    orderId,
    order.refundedPence + amountPence,
    `${formatGBP(amountPence)} ${order.paymentMethod === "cod" ? "refunded by hand" : `refunded through ${order.paymentMethod}`}`
  );
  if (email) await notifyRefunded(updated, amountPence);
  return updated;
}
