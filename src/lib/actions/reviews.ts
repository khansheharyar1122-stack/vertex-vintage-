"use server";

import { hasOrderAccess } from "@/lib/orders/cookies";
import { getOrder } from "@/lib/orders/store";
import { allowRequest } from "@/lib/rate-limit";
import { addReview, canReview } from "@/lib/reviews";
import { firstIssue, reviewSchema } from "@/lib/validation";

/** Only someone holding the private link to a delivered order can review it. */
export async function submitReview(orderId: string, input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (typeof orderId !== "string" || !(await hasOrderAccess(orderId)))
      return { ok: false, error: "Open your order from the link in your email, then try again." };
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    if (!(await allowRequest("review", 10, 60))) return { ok: false, error: "That's a lot of tries. Wait an hour and try again." };
    const order = await getOrder(orderId);
    if (!order || !canReview(order)) return { ok: false, error: "You can leave a review once your order has arrived." };
    if (!(await addReview(order, parsed.data))) return { ok: false, error: "You've already reviewed this order." };
    return { ok: true };
  } catch (err) {
    console.error("[reviews] submit failed:", err);
    return { ok: false, error: "We couldn't save your review. Try again in a moment." };
  }
}
