"use server";

import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { requireAuth } from "@/lib/firebase/require-admin";
import { formatGBP } from "@/lib/format";
import {
  forgetPending,
  grantOrderAccess,
  readPending,
  rememberPending,
} from "@/lib/orders/cookies";
import { settleOrder, startCheckout } from "@/lib/orders/service";
import { OrderError } from "@/lib/orders/store";
import { paymentOptions } from "@/lib/payments/options";
import { applyCoupon } from "@/lib/pricing";
import { allowRequest } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { checkoutSchema, type CheckoutInput } from "@/lib/validation";
import type { Coupon } from "@/types";

export type CheckoutResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; error: string; field?: string; code?: string; productIds?: string[] };

/**
 * The trust boundary for buying. The browser sends product ids, an address and
 * the total it displayed; every price, stock check and charge is worked out
 * here from Firestore.
 */
export async function placeOrder(
  input: CheckoutInput,
  idToken: string | null
): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path.at(-1) ?? "") };
  }
  const data = parsed.data;

  try {
    const allowed = paymentOptions(await getSettings()).some((o) => o.method === data.paymentMethod);
    if (!allowed) return { ok: false, error: "That way of paying isn't available right now." };
    if (!(await allowRequest("checkout", 12, 15)))
      return { ok: false, error: "Too many attempts. Wait a few minutes and try again." };

    const customerId = idToken
      ? await requireAuth(idToken).then((t) => t.uid, () => null)
      : null;

    // Came back from the payment page to try again? Free their own hold first.
    const pending = await readPending();
    if (pending) {
      const result = await settleOrder(pending, "cancelled", "Customer started checkout again");
      await forgetPending();
      if (result === "paid") {
        await grantOrderAccess(pending);
        return { ok: true, redirectUrl: `/order-confirmation/${pending}` };
      }
    }

    const { order, redirectUrl } = await startCheckout({
      ...data,
      couponCode: data.couponCode ? data.couponCode.toUpperCase() : null,
      customerId,
    });
    if (redirectUrl) {
      await rememberPending(order.id);
      return { ok: true, redirectUrl };
    }
    await grantOrderAccess(order.id);
    return { ok: true, redirectUrl: `/order-confirmation/${order.id}` };
  } catch (err) {
    if (err instanceof OrderError)
      return { ok: false, error: err.message, code: err.code, productIds: err.productIds };
    console.error("[checkout] placeOrder failed:", err);
    return { ok: false, error: "Something went wrong and nothing was charged. Please try again." };
  }
}

/** A preview for the order summary. placeOrder checks the code again. */
export async function previewCoupon(
  code: string,
  subtotalPence: number
): Promise<{ ok: true; code: string; discountPence: number } | { ok: false; error: string }> {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,30}$/.test(clean) || !Number.isInteger(subtotalPence))
    return { ok: false, error: "That code isn't valid." };
  if (!isFirebaseAdminConfigured) return { ok: false, error: "Promo codes aren't available right now." };
  try {
    if (!(await allowRequest("coupon", 20, 15)))
      return { ok: false, error: "Too many attempts. Wait a few minutes and try again." };
    const coupon = (await getAdminDb().collection("coupons").doc(clean).get()).data() as Coupon | undefined;
    const check = applyCoupon(coupon, subtotalPence);
    if (check.ok) return { ok: true, code: clean, discountPence: check.discountPence };
    return {
      ok: false,
      error: {
        invalid: "That code isn't valid.",
        expired: "That code has expired.",
        used_up: "That code has been used up.",
        minimum: `Spend ${formatGBP(coupon?.minOrderPence ?? 0)} or more to use this code.`,
      }[check.reason],
    };
  } catch (err) {
    console.error("[checkout] previewCoupon failed:", err);
    return { ok: false, error: "We couldn't check that code. Try again." };
  }
}
