import "server-only";
import { notifyCancelled, notifyConfirmed, notifyRefunded } from "@/lib/email";
import {
  capturePayPal,
  createPayPalOrder,
  isPayPalConfigured,
  lookupPayPalPayment,
  refundPayPal,
} from "@/lib/payments/paypal";
import type { ProviderPayment } from "@/lib/payments/shared";
import {
  closeStripeSession,
  createStripeSession,
  isStripeConfigured,
  lookupStripePayment,
  refundStripe,
} from "@/lib/payments/stripe";
import {
  OrderError,
  attachProviderSession,
  beginCapture,
  createOrder,
  findLapsedHolders,
  getOrder,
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
    try {
      await refundOrder(orderId, order.paidPence);
    } catch (err) {
      // Stays `refund_pending`, which the admin dashboard surfaces.
      console.error(`[orders] automatic refund failed for ${order.orderNumber}:`, err);
    }
    await notifyCancelled(order);
  }
  return outcome;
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
): Promise<"paid" | "released" | "unchanged"> {
  const order = await getOrder(orderId);
  if (!order || order.status !== "pending_payment") return "unchanged";

  let payment: ProviderPayment | null = null;
  if (order.providerSessionId) {
    if (order.paymentMethod === "stripe" && isStripeConfigured())
      payment = await closeStripeSession(order.providerSessionId);
    // PayPal only takes money when we capture, so only a started capture matters.
    if (order.paymentMethod === "paypal" && order.paymentStatus === "processing" && isPayPalConfigured())
      payment = await lookupPayPalPayment(order.providerSessionId);
  }
  if (payment) {
    await completePayment(orderId, payment);
    return "paid";
  }
  return (await releaseOrder(orderId, to, note)) ? "released" : "unchanged";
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
  try {
    const session =
      order.paymentMethod === "stripe"
        ? await createStripeSession(order)
        : await createPayPalOrder(order);
    await attachProviderSession(order.id, session.id);
    return { order, redirectUrl: session.url };
  } catch (err) {
    console.error(`[orders] ${order.paymentMethod} session failed for ${order.orderNumber}:`, err);
    await releaseOrder(order.id, "cancelled", "The payment page couldn't be opened");
    throw new OrderError("We couldn't open the payment page. Nothing was charged. Try again, or pay another way.");
  }
}

/** Captures an approved PayPal order. */
export async function finishPayPal(orderId: string): Promise<"paid" | "declined"> {
  const current = await getOrder(orderId);
  if (!current?.providerSessionId || current.paymentMethod !== "paypal")
    throw new OrderError("That order doesn't exist.", "not_found");
  if (current.paymentRef) return "paid";

  const order = await beginCapture(orderId);
  const payment = await capturePayPal(order.providerSessionId!, orderId);
  if (!payment) {
    await releaseOrder(orderId, "cancelled", "PayPal declined the payment", true);
    return "declined";
  }
  await completePayment(orderId, payment);
  return "paid";
}

/** Asks Stripe directly, for when a shopper returns before the webhook lands. */
export async function syncStripe(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (order?.status !== "pending_payment" || order.paymentMethod !== "stripe" || !order.providerSessionId) return;
  const payment = await lookupStripePayment(order.providerSessionId);
  if (payment) await completePayment(orderId, payment);
}

export async function refundOrder(orderId: string, amountPence: number): Promise<StoredOrder> {
  const order = await getOrder(orderId);
  if (!order) throw new OrderError("That order doesn't exist.", "not_found");
  const left = order.paidPence - order.refundedPence;
  if (!order.paymentRef || left <= 0) throw new OrderError("There is nothing left to refund.", "conflict");
  if (!Number.isInteger(amountPence) || amountPence <= 0 || amountPence > left)
    throw new OrderError("Enter an amount no larger than what's left to refund.");

  // Keyed on what was already refunded, so a double tap can't refund twice.
  const key = `refund_${order.id}_${order.refundedPence}`;
  if (order.paymentMethod === "stripe") await refundStripe(order.paymentRef, amountPence, key);
  if (order.paymentMethod === "paypal") await refundPayPal(order.paymentRef, amountPence, key);

  const updated = await recordRefund(
    orderId,
    order.refundedPence + amountPence,
    order.paymentMethod === "cod" ? "Refunded by hand" : `Refunded through ${order.paymentMethod}`
  );
  await notifyRefunded(updated, amountPence);
  return updated;
}
