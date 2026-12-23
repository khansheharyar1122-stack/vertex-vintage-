import "server-only";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { Coupon, HomeConfig } from "@/types";
import { couponWorks } from "./pricing";

/** Takes down any offer whose promo code has expired, run out or been switched off. */
export async function hideDeadOffers(home: HomeConfig | null): Promise<HomeConfig | null> {
  const codes = Array.from(new Set(home?.sections.filter((s) => s.on && s.code).map((s) => s.code)));
  if (!home || !codes.length) return home;
  let works: string[] = [];
  try {
    if (!isFirebaseAdminConfigured) throw new Error("no server access to Firebase");
    const db = getAdminDb();
    const docs = await db.getAll(...codes.map((c) => db.collection("coupons").doc(c)));
    works = docs.filter((d) => d.exists && couponWorks(d.data() as Coupon)).map((d) => d.id);
  } catch (err) {
    // An offer we can't vouch for is better left off than broken at checkout.
    console.error("[offers] could not check promo codes:", err);
  }
  return { ...home, sections: home.sections.filter((s) => !s.code || works.includes(s.code)) };
}
