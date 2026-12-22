"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import { isCheckoutReady } from "@/lib/payments/options";
import { allowRequest } from "@/lib/rate-limit";

export async function subscribe(email: string): Promise<{ ok: boolean; message: string }> {
  const parsed = z.string().trim().toLowerCase().email().max(200).safeParse(email);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  if (!isCheckoutReady()) return { ok: false, message: "Sign-up isn't open yet. Please try later." };
  try {
    if (!(await allowRequest("newsletter", 5, 60)))
      return { ok: false, message: "Too many attempts. Please try later." };
    await getAdminDb()
      .collection("subscribers")
      .doc(createHash("sha256").update(parsed.data).digest("hex"))
      .set({ email: parsed.data, consentedAt: new Date().toISOString(), source: "footer" }, { merge: true });
    return { ok: true, message: "You're on the list." };
  } catch (err) {
    console.error("[newsletter] subscribe failed:", err);
    return { ok: false, message: "That didn't work. Please try again." };
  }
}
