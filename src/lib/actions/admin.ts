"use server";

import { revalidatePath } from "next/cache";
import { CATEGORY_PRESETS, mergeCategories } from "@/lib/categories";
import { getAdminBucket, getAdminDb } from "@/lib/firebase/admin";
import { AuthError, requireAdmin } from "@/lib/firebase/require-admin";
import { isEmailConfigured, notifyDispatched, notifyReturned, notifyTracking, resendEmails } from "@/lib/email";
import { slugify } from "@/lib/format";
import { cancelOrder, refundOrder, releaseLapsedOrders, settleOrder } from "@/lib/orders/service";
import {
  OrderError,
  advanceOrder,
  closeRefund,
  getOrder,
  markCashCollected,
  updateTracking,
  type StoredOrder,
} from "@/lib/orders/store";
import { isOrderLinkConfigured } from "@/lib/orders/tokens";
import { earlierPrice, recordPrice } from "@/lib/price-history";
import { isPayPalConfigured } from "@/lib/payments/paypal";
import { isStripeConfigured } from "@/lib/payments/stripe";
import { couponWorks } from "@/lib/pricing";
import { toProduct } from "@/lib/products";
import { HIDE_REASONS } from "@/lib/review-rules";
import { getPublishedReviews } from "@/lib/reviews";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { isSiteUrlReady } from "@/lib/site";
import { effectiveStock } from "@/lib/stock";
import {
  categorySchema,
  couponSchema,
  firstIssue,
  fulfilmentSchema,
  homeSchema,
  productSchema,
  publishProblems,
  settingsSchema,
} from "@/lib/validation";
import type { Category, Coupon, OrderStatus, Product, ProductImage, PublicReview, Review, StockStatus, StoreSettings } from "@/types";

/*
 * Every export verifies the caller's ID token and their admin role on the
 * server before doing anything. The /admin pages hide themselves from
 * non-admins too, but that is only for tidiness.
 */

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

class InputError extends Error {}

/** `log` names a change, which is then kept in `adminLog` with who made it. */
async function asAdmin<T>(token: string, run: (uid: string) => Promise<T>, log?: string): Promise<Result<T>> {
  try {
    const { uid, email } = await requireAdmin(token);
    const data = await run(uid);
    if (log)
      await db()
        .collection("adminLog")
        .add({ at: new Date().toISOString(), uid, email: email ?? "", did: log.slice(0, 200) })
        .catch((err) => console.error("[admin] could not write the log:", err));
    return { ok: true, data };
  } catch (err) {
    if (err instanceof AuthError || err instanceof OrderError || err instanceof InputError)
      return { ok: false, error: err.message };
    console.error("[admin] action failed:", err);
    return { ok: false, error: "That didn't work. Check your connection and try again." };
  }
}

const db = () => getAdminDb();
const ID = /^[A-Za-z0-9_-]{1,64}$/;
function checkId(id: string) {
  if (typeof id !== "string" || !ID.test(id)) throw new InputError("That id isn't valid.");
  return id;
}

export const checkAdmin = async (token: string) => asAdmin(token, async () => null);

// --- Products --------------------------------------------------------------

export async function listProducts(token: string): Promise<Result<Product[]>> {
  return asAdmin(token, async () => {
    const snap = await db().collection("products").orderBy("createdAt", "desc").limit(1000).get();
    return snap.docs.map((d) => toProduct(d.id, d.data()));
  });
}

export async function getProduct(
  token: string,
  id: string
): Promise<Result<{ product: Product; orderId: string | null } | null>> {
  return asAdmin(token, async () => {
    const [snap, hold] = await db().getAll(
      db().collection("products").doc(checkId(id)),
      db().collection("holds").doc(id)
    );
    if (!snap.exists) return null;
    return { product: toProduct(snap.id, snap.data()!), orderId: hold.data()?.orderId ?? null };
  });
}

/** Only files this product owns, in our own bucket, can be shown on the site. */
function checkImages(images: ProductImage[], folder: string) {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  for (const i of images) {
    const ok =
      i.path.startsWith(folder) &&
      !i.path.includes("..") &&
      new URL(i.url).pathname === `/v0/b/${bucket}/o/${encodeURIComponent(i.path)}`;
    if (!ok) throw new InputError("One of the photos didn't upload properly. Remove it and add it again.");
  }
}

/** Past orders show the piece's photo, so files are kept once it has been ordered. */
const wasOrdered = async (productId: string) =>
  !(await db().collection("orders").where("productIds", "array-contains", productId).limit(1).get()).empty;

async function deleteFiles(paths: string[]) {
  const results = await Promise.allSettled(
    paths.map((p) => getAdminBucket().file(p).delete({ ignoreNotFound: true }))
  );
  for (const r of results) if (r.status === "rejected") console.error("[admin] file delete failed:", r.reason);
}

/** Creates the product when `id` is new, giving it the next VTX number. */
export async function saveProduct(
  token: string,
  id: string,
  input: unknown
): Promise<Result<{ sku: string; slug: string }>> {
  return asAdmin(token, async () => {
    const parsed = productSchema.safeParse(input);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    const { showWas, ...data } = parsed.data;
    checkImages(data.images, `products/${checkId(id)}/`);
    if (data.publication === "published") {
      const problems = publishProblems(parsed.data);
      if (problems.length) throw new InputError(`Not ready to publish. ${problems.join(" ")}`);
    }

    const ref = db().collection("products").doc(id);
    const counter = db().collection("counters").doc("products");
    const { sku, slug, removed } = await db().runTransaction(async (tx) => {
      const [snap, count] = await tx.getAll(ref, counter);
      const now = new Date().toISOString();
      const existing = snap.exists ? toProduct(id, snap.data()!) : null;
      const publishedAt = existing?.publishedAt ?? (data.publication === "published" ? now : null);

      const prices = recordPrice(existing, data, now);
      const wasPence = showWas ? (earlierPrice(prices, data.pricePence)?.pence ?? null) : null;

      if (existing) {
        // Stock fields are left alone: only orders and setStock may move them.
        tx.update(ref, { ...data, wasPence, prices, publishedAt, updatedAt: now });
        const kept = new Set(data.images.map((i) => i.path));
        return {
          sku: existing.sku,
          slug: existing.slug,
          removed: existing.images.map((i) => i.path).filter((p) => !kept.has(p)),
        };
      }
      const next = (Number(count.data()?.last) || 0) + 1;
      const sku = `VTX-${String(next).padStart(5, "0")}`;
      const slug = `${slugify(data.title)}-${sku.toLowerCase()}`.replace(/^-/, "");
      tx.set(counter, { last: next });
      tx.create(ref, {
        ...data,
        wasPence,
        prices,
        sku,
        slug,
        stockStatus: "available",
        reservedUntil: null,
        publishedAt,
        createdAt: now,
        updatedAt: now,
      });
      return { sku, slug, removed: [] as string[] };
    });
    if (removed.length && !(await wasOrdered(id))) await deleteFiles(removed);
    revalidatePath("/");
    return { sku, slug };
  }, `Saved product ${id}`);
}

/** For a piece sold somewhere else, or one put back on sale by hand. */
export async function setStock(token: string, id: string, to: "available" | "sold"): Promise<Result> {
  return asAdmin(token, async () => {
    if (to !== "available" && to !== "sold") throw new InputError("That stock status isn't valid.");
    await db().runTransaction(async (tx) => {
      const [snap, hold] = await tx.getAll(
        db().collection("products").doc(checkId(id)),
        db().collection("holds").doc(id)
      );
      if (!snap.exists) throw new InputError("That product no longer exists.");
      if (hold.exists) throw new InputError("This piece belongs to an order. Change the order instead.");
      tx.update(snap.ref, { stockStatus: to, reservedUntil: null, updatedAt: new Date().toISOString() });
    });
    revalidatePath("/");
    return null;
  }, `Marked product ${id} as ${to}`);
}

export async function deleteProduct(token: string, id: string): Promise<Result> {
  return asAdmin(token, async () => {
    const images = await db().runTransaction(async (tx) => {
      const [snap, hold] = await tx.getAll(
        db().collection("products").doc(checkId(id)),
        db().collection("holds").doc(id)
      );
      if (!snap.exists) return [];
      if (hold.exists)
        throw new InputError("This piece belongs to an order, so it can't be deleted. Archive it instead.");
      tx.delete(snap.ref);
      return toProduct(id, snap.data()!).images;
    });
    if (!(await wasOrdered(id))) await deleteFiles(images.map((i) => i.path));
    revalidatePath("/");
    return null;
  }, `Deleted product ${id}`);
}

// --- Categories ------------------------------------------------------------

export async function listCategories(token: string): Promise<Result<Category[]>> {
  return asAdmin(token, async () => {
    const snap = await db().collection("categories").get();
    return mergeCategories(snap.docs.map((d) => ({ ...(d.data() as Omit<Category, "slug">), slug: d.id })));
  });
}

export async function saveCategory(token: string, slug: string | null, input: unknown): Promise<Result> {
  return asAdmin(token, async () => {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    const id = slug ?? slugify(parsed.data.title);
    if (!/^[a-z0-9-]{1,70}$/.test(id)) throw new InputError("Use letters or numbers in the name.");
    const ref = db().collection("categories").doc(id);
    if (!slug && (CATEGORY_PRESETS.some((c) => c.slug === id) || (await ref.get()).exists))
      throw new InputError("There's already a category with that name.");
    await ref.set(parsed.data);
    revalidatePath("/");
    return null;
  });
}

export async function deleteCategory(token: string, slug: string): Promise<Result> {
  return asAdmin(token, async () => {
    if (CATEGORY_PRESETS.some((c) => c.slug === slug))
      throw new InputError("Built-in categories can't be deleted. Switch it off instead.");
    const used = await db().collection("products").where("category", "==", slug).limit(1).get();
    if (!used.empty) throw new InputError("Move this category's products somewhere else first.");
    await db().collection("categories").doc(checkId(slug)).delete();
    revalidatePath("/");
    return null;
  });
}

// --- Orders ----------------------------------------------------------------

/**
 * The newest orders, plus every older one that still needs something, so a
 * queue never loses an order just because the shop has been busy since.
 */
async function loadOrders(latest: number): Promise<StoredOrder[]> {
  const orders = db().collection("orders");
  const snaps = await Promise.all([
    orders.orderBy("createdAt", "desc").limit(latest).get(),
    orders.where("status", "in", ["pending_payment", "confirmed", "packing", "dispatched"] satisfies OrderStatus[]).get(),
    orders.where("paymentStatus", "==", "refund_pending").get(),
    orders.where("paymentMethod", "==", "cod").where("paymentStatus", "==", "unpaid").where("status", "==", "delivered").get(),
    orders.where("emailFailed", "==", true).get(),
  ]);
  const byId = new Map(snaps.flatMap((s) => s.docs).map((d) => [d.id, d.data() as StoredOrder]));
  return Array.from(byId.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listOrders(token: string): Promise<Result<StoredOrder[]>> {
  return asAdmin(token, () => loadOrders(500));
}

/** Finds any order, however old, by its exact number or the customer's email. */
export async function findOrders(token: string, query: string): Promise<Result<StoredOrder[]>> {
  return asAdmin(token, async () => {
    const q = String(query).trim().slice(0, 200);
    const orders = db().collection("orders");
    const snap = q.includes("@")
      ? await orders.where("customer.email", "==", q.toLowerCase()).limit(100).get()
      : await orders.where("orderNumber", "==", q.toUpperCase()).limit(1).get();
    return snap.docs.map((d) => d.data() as StoredOrder);
  });
}

export async function readOrder(token: string, id: string): Promise<Result<StoredOrder | null>> {
  return asAdmin(token, () => getOrder(checkId(id)));
}

export async function moveOrder(
  token: string,
  id: string,
  to: OrderStatus,
  shipping?: unknown
): Promise<Result<{ refundFailed: boolean }>> {
  return asAdmin(token, async () => {
    checkId(id);
    let refundFailed = false;
    if (to === "dispatched") {
      const parsed = fulfilmentSchema.safeParse(shipping);
      if (!parsed.success) throw new InputError(firstIssue(parsed.error));
      await notifyDispatched(await advanceOrder(id, to, parsed.data));
    } else if (to === "cancelled") {
      ({ refundFailed } = await cancelOrder(id));
    } else {
      const order = await advanceOrder(id, to);
      if (to === "returned") await notifyReturned(order);
    }
    revalidatePath("/");
    return { refundFailed };
  }, `Moved order ${id} to ${to}`);
}

/** Closes an order nobody has paid for, checking with the provider first. */
export async function cancelUnpaid(token: string, id: string): Promise<Result<string>> {
  return asAdmin(token, async () => {
    const result = await settleOrder(checkId(id), "cancelled", "Cancelled by the shop");
    revalidatePath("/");
    return result;
  }, `Released unpaid order ${id}`);
}

export async function saveTracking(token: string, id: string, shipping: unknown): Promise<Result> {
  return asAdmin(token, async () => {
    const parsed = fulfilmentSchema.safeParse(shipping);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    await notifyTracking(await updateTracking(checkId(id), parsed.data));
    return null;
  }, `Changed tracking for order ${id}`);
}

export async function collectCash(token: string, id: string): Promise<Result> {
  return asAdmin(token, async () => {
    await markCashCollected(checkId(id));
    return null;
  }, `Recorded cash for order ${id}`);
}

/** Sends any failed emails again, or the confirmation if none failed. */
export async function resendOrderEmails(token: string, id: string): Promise<Result> {
  return asAdmin(token, async () => {
    const order = await getOrder(checkId(id));
    if (!order || order.status === "pending_payment" || (!order.failedEmails?.length && !NEXT_LIVE.includes(order.status)))
      throw new InputError("There's no email to send for this order.");
    if (!isEmailConfigured()) throw new InputError("Email isn't set up yet. See the list on the home page.");
    if (!(await resendEmails(order))) throw new InputError("The email didn't send. Check the address, then try again later.");
    return null;
  }, `Sent emails again for order ${id}`);
}
const NEXT_LIVE: OrderStatus[] = ["confirmed", "packing", "dispatched", "delivered"];

/** Marks a deliberately smaller refund as finished. */
export async function finishRefund(token: string, id: string): Promise<Result> {
  return asAdmin(token, async () => {
    await closeRefund(checkId(id));
    return null;
  }, `Closed the refund for order ${id}`);
}

export async function refund(token: string, id: string, amountPence: number): Promise<Result> {
  return asAdmin(token, async () => {
    try {
      await refundOrder(checkId(id), amountPence);
    } catch (err) {
      if (err instanceof OrderError) throw err;
      console.error("[admin] refund failed:", err);
      throw new InputError("The payment provider refused the refund. Check the payment in their dashboard before trying again.");
    }
    return null;
  }, `Refunded ${amountPence}p on order ${id}`);
}

// --- Dashboard, reports, settings, coupons ---------------------------------

export interface Dashboard {
  stock: Record<"draft" | StockStatus, number>;
  toPack: number;
  onTheWay: number;
  awaitingPayment: number;
  refundsDue: number;
  disputes: number;
  emailsFailed: number;
  reviewsWaiting: number;
  cashDuePence: number;
  last30: { orders: number; netPence: number };
  recent: Pick<StoredOrder, "id" | "orderNumber" | "status" | "totalPence" | "createdAt">[];
  /** Money in after refunds for each of the last 30 UK days, oldest first. */
  daily: { date: string; pence: number }[];
  setup: { id: SetupId; label: string; done: boolean; required: boolean }[];
}
export type SetupId = "business" | "contact" | "delivery" | "products" | "pay" | "emails" | "address" | "cleanup" | "links" | "photo";

/** The UK calendar day of a moment, as 2026-12-31. */
const ukDay = (at: string | number) => new Date(at).toLocaleDateString("en-CA", { timeZone: "Europe/London" });

export async function getDashboard(token: string): Promise<Result<Dashboard>> {
  return asAdmin(token, async () => {
    await releaseLapsedOrders().catch((err) => console.error("[admin] sweep failed:", err));
    const [products, orders, settingsSnap, waiting] = await Promise.all([
      db().collection("products").select("publication", "stockStatus", "reservedUntil").get(),
      loadOrders(1000),
      db().collection("settings").doc("store").get(),
      db().collection("reviews").where("status", "==", "new").count().get(),
    ]);
    const s: StoreSettings = { ...DEFAULT_SETTINGS, ...settingsSnap.data() };

    const stock = { draft: 0, available: 0, reserved: 0, sold: 0, dispatched: 0, delivered: 0 };
    for (const d of products.docs) {
      const p = d.data() as Product;
      const status = effectiveStock({ stockStatus: p.stockStatus, reservedUntil: p.reservedUntil ?? null });
      if (status !== "available") stock[status]++;
      else if (p.publication === "published") stock.available++;
      else if (p.publication === "draft") stock.draft++;
    }

    const all = orders;
    // Counted in UK days, so these figures match the Sales page.
    const today = Date.parse(ukDay(Date.now()));
    const net = new Map(Array.from({ length: 30 }, (_, i) => [new Date(today - (29 - i) * 86_400_000).toISOString().slice(0, 10), 0]));
    const paid30 = all.filter((o) => o.paidPence > 0 && net.has(ukDay(o.createdAt)));
    for (const o of paid30) net.set(ukDay(o.createdAt), net.get(ukDay(o.createdAt))! + o.paidPence - o.refundedPence);
    const count = (...st: OrderStatus[]) => all.filter((o) => st.includes(o.status)).length;

    return {
      stock,
      toPack: count("confirmed", "packing"),
      onTheWay: count("dispatched"),
      awaitingPayment: count("pending_payment"),
      refundsDue: all.filter((o) => o.paymentStatus === "refund_pending").length,
      disputes: all.filter((o) => o.dispute).length,
      reviewsWaiting: waiting.data().count,
      emailsFailed: all.filter((o) => o.emailFailed).length,
      cashDuePence: all
        .filter((o) => o.paymentMethod === "cod" && o.paymentStatus === "unpaid" && ["confirmed", "packing", "dispatched", "delivered"].includes(o.status))
        .reduce((sum, o) => sum + o.totalPence, 0),
      last30: {
        orders: paid30.length,
        netPence: paid30.reduce((sum, o) => sum + o.paidPence - o.refundedPence, 0),
      },
      recent: all
        .filter((o) => o.status !== "expired")
        .slice(0, 5)
        .map(({ id, orderNumber, status, totalPence, createdAt }) => ({ id, orderNumber, status, totalPence, createdAt })),
      daily: Array.from(net, ([date, pence]) => ({ date, pence })),
      setup: [
        { id: "business", label: "Business name and address", required: true, done: Boolean(s.legalName && s.legalAddress) },
        { id: "contact", label: "Contact email", required: true, done: Boolean(s.contactEmail) },
        { id: "delivery", label: "Delivery options", required: true, done: s.shippingMethods.some((m) => m.active) },
        { id: "products", label: "Your first product", required: true, done: stock.available + stock.reserved + stock.sold + stock.dispatched + stock.delivered > 0 },
        { id: "address", label: "Website address", required: true, done: isSiteUrlReady && Boolean(process.env.NEXT_PUBLIC_SITE_URL) },
        { id: "pay", label: "Card payments", required: true, done: isStripeConfigured() || isPayPalConfigured() || s.codEnabled },
        { id: "emails", label: "Customer emails", required: true, done: isEmailConfigured() },
        { id: "cleanup", label: "Daily clean-up", required: true, done: Boolean(process.env.CRON_SECRET) },
        { id: "links", label: "Private order links", required: true, done: isOrderLinkConfigured() },
        { id: "photo", label: "Homepage photo", required: false, done: Boolean(s.heroImage) },
      ],
    };
  });
}

export interface ReportRow {
  orderNumber: string;
  date: string;
  method: string;
  items: number;
  subtotalPence: number;
  discountPence: number;
  shippingPence: number;
  paidPence: number;
  refundedPence: number;
}

/** Orders that took money, placed in the period. Dates are UK calendar days. */
export async function getReport(token: string, from: string, to: string): Promise<Result<ReportRow[]>> {
  return asAdmin(token, async () => {
    if (![from, to].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) || from > to)
      throw new InputError("Choose a start date that's before the end date.");
    // Fetch a day either side, then cut on the UK date, so clock changes don't matter.
    const shift = (d: string, days: number) => new Date(Date.parse(d) + days * 86_400_000).toISOString();
    const snap = await db()
      .collection("orders")
      .where("createdAt", ">=", shift(from, -1))
      .where("createdAt", "<", shift(to, 2))
      .orderBy("createdAt", "desc")
      .get();
    return snap.docs
      .map((d) => d.data() as StoredOrder)
      .filter((o) => o.paidPence > 0 && ukDay(o.createdAt) >= from && ukDay(o.createdAt) <= to)
      .map((o) => ({
        orderNumber: o.orderNumber,
        date: ukDay(o.createdAt),
        method: o.paymentMethod,
        items: o.items.length,
        subtotalPence: o.subtotalPence,
        discountPence: o.discountPence,
        shippingPence: o.shippingPence,
        paidPence: o.paidPence,
        refundedPence: o.refundedPence,
      }));
  });
}

export async function readSettings(token: string): Promise<Result<StoreSettings>> {
  return asAdmin(token, async () => ({
    ...DEFAULT_SETTINGS,
    ...(await db().collection("settings").doc("store").get()).data(),
  }));
}

export async function saveSettings(token: string, input: unknown): Promise<Result> {
  return asAdmin(token, async () => {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    // Merged, because the homepage is kept in the same document.
    await db().collection("settings").doc("store").set(parsed.data, { merge: true });
    revalidatePath("/", "layout");
    return null;
  }, "Changed settings");
}

// --- Homepage --------------------------------------------------------------

export interface HomeEditor {
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
  reviews: PublicReview[];
  codes: string[];
}

/** Everything the homepage is made from, so the editor can preview it exactly. */
export async function readHome(token: string): Promise<Result<HomeEditor>> {
  return asAdmin(token, async () => {
    const [settings, products, categories, coupons, reviews] = await Promise.all([
      db().collection("settings").doc("store").get(),
      db().collection("products").where("publication", "==", "published").where("stockStatus", "in", ["available", "reserved"]).get(),
      db().collection("categories").get(),
      db().collection("coupons").get(),
      getPublishedReviews(),
    ]);
    return {
      settings: { ...DEFAULT_SETTINGS, ...settings.data() },
      products: products.docs
        .map((d) => toProduct(d.id, d.data()))
        .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")),
      categories: mergeCategories(categories.docs.map((d) => ({ ...(d.data() as Category), slug: d.id }))),
      reviews,
      codes: coupons.docs.map((d) => d.data() as Coupon).filter(couponWorks).map((c) => c.code),
    };
  });
}

const homeImages = (s: Pick<StoreSettings, "heroImage" | "home">) =>
  [s.heroImage, ...(s.home?.sections.map((x) => x.image) ?? [])].filter((i): i is ProductImage => Boolean(i));

export async function saveHome(token: string, input: unknown): Promise<Result> {
  return asAdmin(token, async () => {
    const parsed = homeSchema.safeParse(input);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    checkImages(homeImages(parsed.data), "site/");
    for (const { code } of parsed.data.home.sections) {
      if (code && !(await db().collection("coupons").doc(code).get()).exists)
        throw new InputError(`There's no promo code called ${code}. Add it under Promo codes first.`);
    }
    const ref = db().collection("settings").doc("store");
    const old = { ...DEFAULT_SETTINGS, ...(await ref.get()).data() } as StoreSettings;
    // mergeFields swaps each of these whole; a plain merge would blend the old photo into the new.
    await ref.set(parsed.data, { mergeFields: Object.keys(parsed.data) });
    const kept = new Set(homeImages(parsed.data).map((i) => i.path));
    await deleteFiles(homeImages(old).map((i) => i.path).filter((p) => !kept.has(p)));
    revalidatePath("/", "layout");
    return null;
  }, "Changed the homepage");
}

// --- Reviews ---------------------------------------------------------------

export async function listReviews(token: string): Promise<Result<Review[]>> {
  return asAdmin(token, async () =>
    (await db().collection("reviews").orderBy("createdAt", "desc").limit(500).get()).docs.map((d) => d.data() as Review)
  );
}

/** Hiding needs a reason from the list, and a low score isn't one of them. */
export async function moderateReview(
  token: string,
  id: string,
  change: { status: "shown" } | { status: "hidden"; because: string } | { reply: string }
): Promise<Result> {
  return asAdmin(token, async () => {
    const ref = db().collection("reviews").doc(checkId(id));
    if (!(await ref.get()).exists) throw new InputError("That review no longer exists.");
    if ("reply" in change) await ref.update({ reply: String(change.reply).trim().slice(0, 1000) });
    else if (change.status === "shown") await ref.update({ status: "shown", hiddenBecause: "" });
    else {
      if (!(HIDE_REASONS as readonly string[]).includes(change.because)) throw new InputError("Choose why you're hiding it.");
      await ref.update({ status: "hidden", hiddenBecause: change.because });
    }
    revalidatePath("/");
    revalidatePath("/reviews");
    return null;
  }, "reply" in change ? `Replied to review ${id}` : `Set review ${id} to ${change.status}`);
}

export async function listCoupons(token: string): Promise<Result<Coupon[]>> {
  return asAdmin(token, async () =>
    (await db().collection("coupons").get()).docs.map((d) => d.data() as Coupon)
  );
}

export async function saveCoupon(token: string, input: unknown): Promise<Result> {
  return asAdmin(token, async () => {
    const parsed = couponSchema.safeParse(input);
    if (!parsed.success) throw new InputError(firstIssue(parsed.error));
    const ref = db().collection("coupons").doc(parsed.data.code);
    await db().runTransaction(async (tx) => {
      const timesUsed = (await tx.get(ref)).data()?.timesUsed ?? 0;
      tx.set(ref, { ...parsed.data, timesUsed });
    });
    return null;
  }, "Saved a promo code");
}

export async function deleteCoupon(token: string, code: string): Promise<Result> {
  return asAdmin(token, async () => {
    await db().collection("coupons").doc(checkId(code)).delete();
    return null;
  }, `Deleted promo code ${code}`);
}
