import "server-only";
import { cookies } from "next/headers";
import { SITE_URL } from "@/lib/site";
import { orderToken, verifyOrderToken } from "./tokens";

const PENDING = "vv_pending";
const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: SITE_URL.startsWith("https://"),
};

/** Lets this browser open the order without its token sitting in the URL. */
export function grantOrderAccess(orderId: string) {
  cookies().set(`vv_order_${orderId}`, orderToken(orderId), {
    ...base,
    path: `/order-confirmation/${orderId}`,
    maxAge: 60 * 60 * 24 * 60,
  });
}

export const hasOrderAccess = (orderId: string) =>
  verifyOrderToken(orderId, cookies().get(`vv_order_${orderId}`)?.value);

/** Remembers an unpaid order, so trying again releases this shopper's own hold. */
export function rememberPending(orderId: string) {
  cookies().set(PENDING, `${orderId}.${orderToken(orderId)}`, { ...base, path: "/", maxAge: 7200 });
}

export function readPending(): string | null {
  const [id, token] = (cookies().get(PENDING)?.value ?? "").split(".");
  return id && verifyOrderToken(id, token) ? id : null;
}

export const forgetPending = () => cookies().delete(PENDING);
