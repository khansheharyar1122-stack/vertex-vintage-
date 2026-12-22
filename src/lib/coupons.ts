import { collection, getDocs, query, where } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "./firebase/client";

export interface CouponResult {
  valid: boolean;
  discount: number;
  message: string;
}

// Deliberately async + pure — never trust a client-supplied discount amount.
// Reads the real `coupons` collection (public read per firestore.rules).
// This function is called both for the checkout page's live preview AND,
// independently, inside the server action at order-creation time — the
// preview is a convenience, never the final authority.
export async function validateCoupon(code: string, subtotal: number): Promise<CouponResult> {
  if (!isFirebaseConfigured) {
    return { valid: false, discount: 0, message: "Coupons aren't available right now." };
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return { valid: false, discount: 0, message: "Enter a code first." };
  }

  try {
    const snap = await getDocs(
      query(collection(getFirebaseDb(), "coupons"), where("code", "==", trimmed.toUpperCase()))
    );
    const found = snap.docs[0]?.data();

    if (!found || !found.active) {
      return { valid: false, discount: 0, message: "This code isn't valid." };
    }
    if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
      return { valid: false, discount: 0, message: "This code has expired." };
    }
    if ((found.timesUsed ?? 0) >= (found.usageLimit ?? Infinity)) {
      return { valid: false, discount: 0, message: "This code has reached its usage limit." };
    }
    if (subtotal < (found.minOrderAmount ?? 0)) {
      return {
        valid: false,
        discount: 0,
        message: `Add Rs. ${found.minOrderAmount - subtotal} more to use this code.`,
      };
    }

    const discount =
      found.type === "percentage" ? Math.round((subtotal * found.value) / 100) : found.value;

    return { valid: true, discount, message: "Code applied." };
  } catch (err) {
    console.error("[coupons] validateCoupon failed:", err);
    return { valid: false, discount: 0, message: "Couldn't validate this code right now." };
  }
}
