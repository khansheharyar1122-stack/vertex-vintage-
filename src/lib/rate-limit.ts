import "server-only";
import { headers } from "next/headers";
import { getAdminDb } from "@/lib/firebase/admin";
import { hmac } from "@/lib/orders/tokens";

/**
 * `cost` lets one request use up more than one unit of the allowance.
 * Fixed-window limit per visitor, kept in Firestore so it holds across
 * serverless instances. The IP address is stored only as a keyed hash.
 */
export async function allowRequest(action: string, max: number, windowMinutes: number, cost = 1): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const db = getAdminDb();
  const ref = db.collection("rateLimits").doc(hmac("rate", `${action}:${ip}`));
  return db.runTransaction(async (tx) => {
    const now = Date.now();
    const data = (await tx.get(ref)).data() as { count: number; resetAt: Date | { toMillis(): number } } | undefined;
    const resetAt = data && "toMillis" in data.resetAt ? data.resetAt.toMillis() : 0;
    if (!data || resetAt <= now) {
      // `resetAt` is a real timestamp so a Firestore TTL policy can clear it.
      tx.set(ref, { count: cost, resetAt: new Date(now + windowMinutes * 60_000) });
      return true;
    }
    if (data.count + cost > max) return false;
    tx.update(ref, { count: data.count + cost });
    return true;
  });
}
