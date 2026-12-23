"use server";

import { revokeOrderAccess } from "@/lib/orders/cookies";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, requireAuth } from "@/lib/firebase/require-admin";
import { orderToken } from "@/lib/orders/tokens";
import { canReview } from "@/lib/reviews";
import type { Order, OrderStatus } from "@/types";

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalPence: number;
  itemCount: number;
  firstTitle: string;
  image: string;
  createdAt: string;
  href: string;
  /** Delivered, and not reviewed yet. */
  canReview: boolean;
}

export async function getMyOrders(
  idToken: string
): Promise<{ ok: true; orders: OrderSummary[] } | { ok: false; error: string }> {
  try {
    const { uid } = await requireAuth(idToken);
    const snap = await getAdminDb()
      .collection("orders")
      .where("customerId", "==", uid)
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const arrived = snap.docs.filter((d) => canReview(d.data() as Order)).map((d) => getAdminDb().collection("reviews").doc(d.id));
    const reviewed = new Set(arrived.length ? (await getAdminDb().getAll(...arrived)).filter((d) => d.exists).map((d) => d.id) : []);
    return {
      ok: true,
      orders: snap.docs
        .map((d) => d.data() as Order)
        // Abandoned payment attempts aren't orders as far as a customer's concerned.
        .filter((o) => o.status !== "expired" && !(o.status === "cancelled" && !o.paymentRef && o.paymentMethod !== "cod"))
        .map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          totalPence: o.totalPence,
          itemCount: o.items.length,
          firstTitle: o.items[0]?.title ?? "",
          image: o.items[0]?.image ?? "",
          createdAt: o.createdAt,
          canReview: canReview(o) && !reviewed.has(o.id),
          href: `/api/orders/${o.id}/access?t=${orderToken(o.id)}`,
        })),
    };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[account] getMyOrders failed:", err);
    return { ok: false, error: "We couldn't load your orders. Try again." };
  }
}

/** Closes order pages on this device when someone signs out of it. */
export async function forgetOrders(): Promise<void> {
  await revokeOrderAccess();
}
