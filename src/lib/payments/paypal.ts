import "server-only";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { orderToken } from "@/lib/orders/tokens";
import type { Order } from "@/types";
import { liveAllowed, ProviderRefusal, type PaymentResult, type ProviderPayment } from "./shared";

// PayPal Orders v2 over plain REST, using the redirect flow. The buyer approves
// on paypal.com and our server captures, so the browser never decides anything.

const isLive = () => process.env.PAYPAL_ENV === "live";
const base = () => (isLive() ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

export const isPayPalConfigured = () =>
  Boolean(
    process.env.PAYPAL_CLIENT_ID &&
      process.env.PAYPAL_CLIENT_SECRET &&
      process.env.PAYPAL_WEBHOOK_ID
  ) &&
  (!isLive() || liveAllowed());

export const isPayPalTestMode = () => !isLive();

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now()) return cached.token;
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`PayPal sign-in failed (${res.status}).`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return data.access_token;
}

export class PayPalError extends Error {
  constructor(
    public status: number,
    public issue: string
  ) {
    super(`PayPal request failed (${status} ${issue}).`);
  }
}

async function call<T>(path: string, init: { method?: string; body?: unknown; requestId?: string } = {}) {
  const res = await fetch(`${base()}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new PayPalError(res.status, data?.details?.[0]?.issue ?? data?.name ?? "UNKNOWN");
  return data as T;
}

interface Money {
  currency_code: string;
  value: string;
}
interface Capture {
  id: string;
  status: string;
  amount: Money;
}
interface PayPalOrder {
  id: string;
  status: string;
  links?: { rel: string; href: string }[];
  purchase_units?: { payments?: { captures?: Capture[] } }[];
}

const money = (pence: number): Money => ({ currency_code: "GBP", value: (pence / 100).toFixed(2) });

export function paymentFromCapture(c: Capture): ProviderPayment | null {
  if (c.status !== "COMPLETED" && c.status !== "PARTIALLY_REFUNDED") return null;
  return {
    ref: c.id,
    amountPence: Math.round(Number(c.amount.value) * 100),
    currency: c.amount.currency_code,
  };
}

function paymentFromOrder(o: PayPalOrder): PaymentResult {
  const captures = (o.purchase_units ?? []).flatMap((u) => u.payments?.captures ?? []);
  for (const c of captures) {
    const p = paymentFromCapture(c);
    if (p) return p;
  }
  // PayPal can hold a payment for review. It may still go through.
  return captures.some((c) => c.status === "PENDING") ? "pending" : null;
}

export async function createPayPalOrder(order: Order): Promise<{ id: string; url: string }> {
  const query = `order=${order.id}&t=${orderToken(order.id)}`;
  const a = order.shippingAddress;
  const created = await call<PayPalOrder>("/v2/checkout/orders", {
    method: "POST",
    requestId: `create_${order.id}`,
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: order.id,
          invoice_id: order.orderNumber,
          description: `${SITE_NAME} ${order.orderNumber}`,
          amount: {
            ...money(order.totalPence),
            breakdown: {
              item_total: money(order.subtotalPence),
              shipping: money(order.shippingPence),
              discount: money(order.discountPence),
            },
          },
          items: order.items.map((i) => ({
            name: i.title.slice(0, 127),
            sku: i.sku,
            quantity: "1",
            category: "PHYSICAL_GOODS",
            unit_amount: money(i.pricePence),
          })),
          shipping: {
            name: { full_name: order.customer.name },
            address: {
              address_line_1: a.line1,
              ...(a.line2 ? { address_line_2: a.line2 } : {}),
              admin_area_2: a.city,
              ...(a.county ? { admin_area_1: a.county } : {}),
              postal_code: a.postcode,
              country_code: "GB",
            },
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: SITE_NAME,
            locale: "en-GB",
            user_action: "PAY_NOW",
            shipping_preference: "SET_PROVIDED_ADDRESS",
            payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
            return_url: `${SITE_URL}/api/paypal/return?${query}`,
            cancel_url: `${SITE_URL}/api/checkout/cancel?${query}`,
          },
        },
      },
    },
  });
  const url = created.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
  if (!url) throw new Error("PayPal returned no approval link.");
  return { id: created.id, url };
}

export async function lookupPayPalPayment(paypalOrderId: string): Promise<PaymentResult> {
  return paymentFromOrder(await call<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`));
}

/** Takes the money for an approved order. Null when PayPal declined it. */
export async function capturePayPal(
  paypalOrderId: string,
  orderId: string
): Promise<PaymentResult> {
  try {
    return paymentFromOrder(
      await call<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
        method: "POST",
        body: {},
        requestId: `capture_${orderId}`,
      })
    );
  } catch (err) {
    if (err instanceof PayPalError && err.issue === "ORDER_ALREADY_CAPTURED")
      return lookupPayPalPayment(paypalOrderId);
    if (err instanceof PayPalError && err.status === 422) return null;
    throw err;
  }
}

export async function refundPayPal(ref: string, amountPence: number, idempotencyKey: string) {
  try {
    await call(`/v2/payments/captures/${encodeURIComponent(ref)}/refund`, {
      method: "POST",
      body: { amount: money(amountPence) },
      requestId: idempotencyKey,
    });
  } catch (err) {
    if (err instanceof PayPalError && [400, 403, 404, 422].includes(err.status))
      throw new ProviderRefusal(err.message);
    throw err;
  }
}

/** Reads a refund or reversal event: which capture, and the total sent back so far. */
export function refundFromEvent(resource: {
  links?: { rel: string; href: string }[];
  seller_payable_breakdown?: { total_refunded_amount?: Money };
}): { ref: string; totalPence: number | null } | null {
  const ref = resource.links?.find((l) => l.rel === "up")?.href.match(/\/captures\/([^/?]+)/)?.[1];
  if (!ref) return null;
  const total = resource.seller_payable_breakdown?.total_refunded_amount?.value;
  return { ref, totalPence: total ? Math.round(Number(total) * 100) : null };
}

/** Asks PayPal whether it really sent this webhook. */
export async function verifyPayPalWebhook(body: string, headers: Headers): Promise<boolean> {
  const h = (name: string) => headers.get(`paypal-${name}`);
  if (!h("transmission-sig") || !h("transmission-id")) return false;
  const result = await call<{ verification_status: string }>(
    "/v1/notifications/verify-webhook-signature",
    {
      method: "POST",
      body: {
        auth_algo: h("auth-algo"),
        cert_url: h("cert-url"),
        transmission_id: h("transmission-id"),
        transmission_sig: h("transmission-sig"),
        transmission_time: h("transmission-time"),
        webhook_id: process.env.PAYPAL_WEBHOOK_ID,
        webhook_event: JSON.parse(body),
      },
    }
  );
  return result.verification_status === "SUCCESS";
}
