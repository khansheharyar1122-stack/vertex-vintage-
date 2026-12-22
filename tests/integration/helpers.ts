import { getAdminDb } from "@/lib/firebase/admin";
import type { NewOrder } from "@/lib/orders/store";

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;

export async function wipe() {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: "DELETE" }
  );
  await getAdminDb().collection("settings").doc("store").set({
    shippingMethods: [{ id: "std", name: "Tracked", estimate: "", pricePence: 400, active: true }],
    codEnabled: true,
  });
}

export async function addProduct(id: string, extra: object = {}) {
  await getAdminDb().collection("products").doc(id).set({
    sku: `VTX-${id}`, slug: id, title: `Piece ${id}`, description: "d", brand: "", category: "jackets",
    audience: "unisex", sizeLabel: "M", colour: "", measurements: { chest: 50 }, condition: "Good", flaws: [],
    pricePence: 3000, images: [], publication: "published", stockStatus: "available", reservedUntil: null,
    featured: false, publishedAt: "2026-01-01T00:00:00Z", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
    ...extra,
  });
}

export const order = (productIds: string[], extra: Partial<NewOrder> = {}): NewOrder => ({
  productIds,
  customer: { name: "Test Buyer", email: "buyer@example.com", phone: "+447700900123" },
  shippingAddress: { line1: "1 High St", line2: "", city: "Leeds", county: "", postcode: "LS1 4AP", country: "GB" },
  shippingMethodId: "std",
  paymentMethod: "stripe",
  couponCode: null,
  expectedTotalPence: productIds.length * 3000 + 400,
  customerId: null,
  ...extra,
});

export const product = async (id: string) =>
  (await getAdminDb().collection("products").doc(id).get()).data()!;
export const hold = async (id: string) =>
  (await getAdminDb().collection("holds").doc(id).get()).data();

/** Winds an order's hold back so it has already lapsed. */
export async function lapse(orderId: string) {
  const db = getAdminDb();
  const past = "2020-01-01T00:00:00.000Z";
  const o = (await db.collection("orders").doc(orderId).get()).data()!;
  await db.collection("orders").doc(orderId).update({ reservedUntil: past });
  for (const i of o.items) {
    await db.collection("products").doc(i.productId).update({ reservedUntil: past });
    await db.collection("holds").doc(i.productId).update({ reservedUntil: past });
  }
}
