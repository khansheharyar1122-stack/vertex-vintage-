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
export async function grantOrderAccess(orderId: string) {
  (await cookies()).set(`vv_order_${orderId}`, orderToken(orderId), {
    ...base,
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}

/** Forgets every order this browser could open. For signing out. */
export async function revokeOrderAccess() {
  const jar = await cookies();
  for (const c of jar.getAll()) if (c.name.startsWith("vv_order_")) jar.delete(c.name);
}

/** Async: always await it. An un-awaited promise is truthy and would let anyone in. */
export async function hasOrderAccess(orderId: string): Promise<boolean> {
  return verifyOrderToken(orderId, (await cookies()).get(`vv_order_${orderId}`)?.value);
}

/** Remembers an unpaid order, so trying again releases this shopper's own hold. */
export async function rememberPending(orderId: string) {
  (await cookies()).set(PENDING, `${orderId}.${orderToken(orderId)}`, { ...base, path: "/", maxAge: 7200 });
}

export async function readPending(): Promise<string | null> {
  const [id, token] = ((await cookies()).get(PENDING)?.value ?? "").split(".");
  return id && verifyOrderToken(id, token) ? id : null;
}

export async function forgetPending() {
  (await cookies()).delete(PENDING);
}
