"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import { isServerReady } from "@/lib/payments/options";
import { allowRequest } from "@/lib/rate-limit";

const address = z.string().trim().toLowerCase().email().max(200);
const docFor = (email: string) =>
  getAdminDb().collection("subscribers").doc(createHash("sha256").update(email).digest("hex"));

export async function subscribe(email: string): Promise<{ ok: boolean; message: string }> {
  const parsed = address.safeParse(email);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  if (!isServerReady()) return { ok: false, message: "Sign-up isn't open yet. Please try later." };
  try {
    if (!(await allowRequest("newsletter", 5, 60)))
      return { ok: false, message: "Too many attempts. Please try later." };
    await docFor(parsed.data).set({ email: parsed.data, consentedAt: new Date().toISOString(), source: "footer" }, { merge: true });
    return { ok: true, message: "You're on the list." };
  } catch (err) {
    console.error("[newsletter] subscribe failed:", err);
    return { ok: false, message: "That didn't work. Please try again." };
  }
}

/** Says the same thing whether or not the address was on the list. */
export async function unsubscribe(email: string): Promise<{ ok: boolean; message: string }> {
  const parsed = address.safeParse(email);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  try {
    if (!isServerReady() || !(await allowRequest("newsletter-off", 10, 60)))
      return { ok: false, message: "We can't do that right now. Please try later." };
    await docFor(parsed.data).delete();
    return { ok: true, message: "Done. We won't email you about new pieces." };
  } catch (err) {
    console.error("[newsletter] unsubscribe failed:", err);
    return { ok: false, message: "That didn't work. Please try again." };
  }
}
