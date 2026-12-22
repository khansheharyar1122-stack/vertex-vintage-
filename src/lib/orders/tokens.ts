import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Guests have no account, so each order has an unguessable link. The token is
// derived from the order id, which means it can be re-created for emails
// without ever being stored.
const secret = () => process.env.ORDER_LINK_SECRET ?? "";

export const isOrderLinkConfigured = () => secret().length >= 32;

export function hmac(purpose: string, value: string): string {
  if (!isOrderLinkConfigured()) throw new Error("ORDER_LINK_SECRET must be at least 32 characters.");
  return createHmac("sha256", secret()).update(`${purpose}:${value}`).digest("base64url");
}

export const orderToken = (orderId: string) => hmac("order", orderId);

export function verifyOrderToken(orderId: string, token: string | null | undefined): boolean {
  if (!token || !isOrderLinkConfigured()) return false;
  const a = Buffer.from(orderToken(orderId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
