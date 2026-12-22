import type { Coupon, ShippingMethod, StoreSettings } from "@/types";

// Pure money maths, shared by the checkout preview and the server transaction
// that writes the order. Everything is integer pence.

export function shippingCost(
  method: ShippingMethod,
  discountedSubtotal: number,
  settings: Pick<StoreSettings, "freeShippingOverPence">
): number {
  const free = settings.freeShippingOverPence;
  return free != null && discountedSubtotal >= free ? 0 : method.pricePence;
}

export type CouponCheck =
  | { ok: true; discountPence: number }
  | { ok: false; reason: "invalid" | "expired" | "used_up" | "minimum" };

export function applyCoupon(
  coupon: Coupon | null | undefined,
  subtotalPence: number,
  now = Date.now()
): CouponCheck {
  if (!coupon || !coupon.active) return { ok: false, reason: "invalid" };
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) < now) return { ok: false, reason: "expired" };
  if (coupon.usageLimit != null && coupon.timesUsed >= coupon.usageLimit)
    return { ok: false, reason: "used_up" };
  if (subtotalPence < coupon.minOrderPence) return { ok: false, reason: "minimum" };
  const raw =
    coupon.type === "percentage" ? Math.round((subtotalPence * coupon.value) / 100) : coupon.value;
  return { ok: true, discountPence: Math.min(raw, subtotalPence) };
}
