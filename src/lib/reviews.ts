import "server-only";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { Order, PublicReview, Review } from "@/types";

// Browsers never touch this collection: reviews are read and written here,
// so an order number or a hidden review can't leak out.

const reviews = () => getAdminDb().collection("reviews");

/** Every review on show, newest first. */
export async function getPublishedReviews(): Promise<PublicReview[]> {
  if (!isFirebaseAdminConfigured) return [];
  try {
    const snap = await reviews().where("status", "==", "shown").limit(1000).get();
    return snap.docs
      .map((d) => d.data() as Review)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ id, name, rating, text, piece, reply, createdAt }) => ({ id, name, rating, text, piece, reply, createdAt }));
  } catch (err) {
    console.error("[reviews] could not be read:", err);
    return [];
  }
}

export const canReview = (o: Pick<Order, "status">) => o.status === "delivered" || o.status === "returned";

export const getReview = async (orderId: string): Promise<Review | null> =>
  ((await reviews().doc(orderId).get()).data() as Review | undefined) ?? null;

/** False when this order already has one. The order id is the key, so it can only have one. */
export async function addReview(order: Order, input: Pick<Review, "name" | "rating" | "text">): Promise<boolean> {
  const review: Review = {
    ...input,
    id: order.id,
    orderNumber: order.orderNumber,
    piece: order.items[0]?.title ?? "",
    status: "new",
    hiddenBecause: "",
    reply: "",
    createdAt: new Date().toISOString(),
  };
  try {
    await reviews().doc(order.id).create(review);
    return true;
  } catch (err) {
    if ((err as { code?: number }).code === 6) return false; // already exists
    throw err;
  }
}
