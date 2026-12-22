import "server-only";
import Stripe from "stripe";
import { SITE_NAME, SITE_URL, STRIPE_SESSION_MINUTES } from "@/lib/site";
import { orderToken } from "@/lib/orders/tokens";
import type { Order } from "@/types";
import { liveAllowed, ProviderRefusal, type ProviderPayment } from "./shared";

const key = () => process.env.STRIPE_SECRET_KEY ?? "";
const isLiveKey = () => /^(sk|rk)_live_/.test(key());

/** Live keys are ignored until PAYMENTS_LIVE_ENABLED is set on purpose. */
export const isStripeConfigured = () =>
  Boolean(key() && process.env.STRIPE_WEBHOOK_SECRET) && (!isLiveKey() || liveAllowed());

export const isStripeTestMode = () => !isLiveKey();

let client: Stripe | null = null;
function stripe(): Stripe {
  if (!client) client = new Stripe(key(), { maxNetworkRetries: 1, timeout: 10_000 });
  return client;
}

/** Hosted Checkout: card details go straight to Stripe and never reach us. */
export async function createStripeSession(order: Order): Promise<{ id: string; url: string }> {
  const s = stripe();
  const discounts = order.discountPence
    ? [
        {
          coupon: (
            await s.coupons.create(
              {
                amount_off: order.discountPence,
                currency: "gbp",
                duration: "once",
                name: order.couponCode ?? "Discount",
                max_redemptions: 1,
              },
              { idempotencyKey: `coupon_${order.id}` }
            )
          ).id,
        },
      ]
    : undefined;

  const token = orderToken(order.id);
  const session = await s.checkout.sessions.create(
    {
      mode: "payment",
      // Cards (with Apple/Google Pay) settle at once. Delayed methods could
      // leave a one-off piece held for days.
      payment_method_types: ["card"],
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      payment_intent_data: {
        metadata: { orderId: order.id },
        description: `${SITE_NAME} ${order.orderNumber}`,
      },
      customer_email: order.customer.email,
      line_items: order.items.map((i) => ({
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: i.pricePence,
          product_data: {
            name: i.title,
            metadata: { sku: i.sku },
            ...(i.image.startsWith("https://") ? { images: [i.image] } : {}),
          },
        },
      })),
      discounts,
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: order.shippingMethod.name,
            fixed_amount: { amount: order.shippingPence, currency: "gbp" },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + STRIPE_SESSION_MINUTES * 60,
      success_url: `${SITE_URL}/api/orders/${order.id}/access?t=${token}`,
      cancel_url: `${SITE_URL}/api/checkout/cancel?order=${order.id}&t=${token}`,
    },
    { idempotencyKey: `checkout_${order.id}` }
  );
  if (!session.url) throw new Error("Stripe returned no checkout URL.");
  return { id: session.id, url: session.url };
}

/** The payment in a session, or null while it is unpaid. */
export function paymentFromSession(session: Stripe.Checkout.Session): ProviderPayment | null {
  if (session.payment_status !== "paid" || !session.payment_intent) return null;
  return {
    ref:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent.id,
    amountPence: session.amount_total ?? 0,
    currency: session.currency ?? "",
  };
}

export async function lookupStripePayment(sessionId: string): Promise<ProviderPayment | null> {
  return paymentFromSession(await stripe().checkout.sessions.retrieve(sessionId));
}

/** Closes a session so it can't be paid later. Returns the payment if it already was. */
export async function closeStripeSession(sessionId: string): Promise<ProviderPayment | null> {
  const s = stripe();
  const session = await s.checkout.sessions.retrieve(sessionId);
  if (session.status !== "open") return paymentFromSession(session);
  try {
    await s.checkout.sessions.expire(sessionId);
    return null;
  } catch {
    // Paid between the two calls, or a network fault. Asking again settles it.
    const again = await s.checkout.sessions.retrieve(sessionId);
    if (again.status === "open") throw new Error("Stripe session could not be closed.");
    return paymentFromSession(again);
  }
}

export async function refundStripe(ref: string, amountPence: number, idempotencyKey: string) {
  try {
    await stripe().refunds.create({ payment_intent: ref, amount: amountPence }, { idempotencyKey });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 400 || status === 402 || status === 404) throw new ProviderRefusal((err as Error).message);
    throw err;
  }
}

/** Throws unless the signature proves the event came from Stripe. */
export function readStripeEvent(body: string, signature: string): Stripe.Event {
  return stripe().webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
}
