"use server";

import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { Address, CartLine, Order, ProductVariant } from "@/types";

export interface PlaceOrderInput {
  // Only SKU + quantity are trusted for pricing — everything else about each
  // line (name, image, unitPrice) is resolved server-side below, from the
  // Firestore product document itself. Any client-supplied values for those
  // fields are discarded, not merged.
  items: { sku: string; quantity: number }[];
  couponCode?: string;
  shippingAddress: Address;
  paymentMethod: "cod" | "card";
}

export interface PlaceOrderResult {
  ok: boolean;
  order?: Order;
  error?: string;
}

const SHIPPING_FLAT_RATE = 250;
const FREE_SHIPPING_THRESHOLD = 3500;

/**
 * The real trust boundary. Runs entirely server-side using the Firebase
 * Admin SDK (bypasses Firestore security rules by design — that's why
 * firestore.rules has `orders: allow create: if false` for clients; this
 * action is the only legitimate writer). Everything that determines money —
 * price, stock, discount, shipping, total — is re-derived from Firestore
 * inside a single transaction, never taken from the browser.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (!isFirebaseAdminConfigured) {
    return {
      ok: false,
      error:
        "Order placement isn't available yet — Firebase Admin isn't configured in this environment.",
    };
  }
  if (!input.items?.length) {
    return { ok: false, error: "Your cart is empty." };
  }
  if (!input.shippingAddress?.fullName || !input.shippingAddress?.phone) {
    return { ok: false, error: "Missing required shipping information." };
  }

  const db = getAdminDb();

  try {
    const order = await db.runTransaction(async (tx) => {
      // ---- 1. READ PHASE (transactions require all reads before writes) ----
      // Every SKU could belong to a different product doc, so find each
      // product by SKU first (small catalog scan via a plain query — reads
      // happen outside the transaction snapshot for the query itself, but
      // we re-read each candidate doc transactionally below for the actual
      // stock check, which is what matters for correctness).
      const productSnaps = await db.collection("products").get();

      type Resolved = { productRef: FirebaseFirestore.DocumentReference; variantIndex: number; line: CartLine };
      const resolved: Resolved[] = [];

      for (const item of input.items) {
        const quantity = Math.max(1, Math.floor(item.quantity));
        let match: Resolved | null = null;

        for (const snap of productSnaps.docs) {
          const data = snap.data();
          if (data.status !== "active") continue;
          const variants: ProductVariant[] = Array.isArray(data.variants) ? data.variants : [];
          const idx = variants.findIndex((v) => v.sku === item.sku);
          if (idx === -1) continue;

          match = {
            productRef: snap.ref,
            variantIndex: idx,
            line: {
              productId: snap.id,
              slug: data.slug,
              name: data.name,
              image: Array.isArray(data.images) ? data.images[0] ?? "" : "",
              color: variants[idx].color,
              size: variants[idx].size,
              unitPrice: data.salePrice ?? data.price,
              quantity,
              sku: item.sku,
            },
          };
          break;
        }

        if (!match) {
          throw new Error("One of the items in your cart is no longer available.");
        }
        resolved.push(match);
      }

      // Re-read each matched product doc transactionally so stock is
      // checked against the exact snapshot this transaction will commit
      // against — this is what makes the deduction atomic under concurrent
      // orders, not the earlier collection scan.
      const freshReads = await Promise.all(resolved.map((r) => tx.get(r.productRef)));

      const subtotalLines: CartLine[] = [];
      const writes: { ref: FirebaseFirestore.DocumentReference; variants: ProductVariant[] }[] = [];

      for (let i = 0; i < resolved.length; i++) {
        const { variantIndex, line, productRef } = resolved[i];
        const freshData = freshReads[i].data();
        if (!freshData) throw new Error(`${line.name} is no longer available.`);

        const variants: ProductVariant[] = Array.isArray(freshData.variants)
          ? [...freshData.variants]
          : [];
        const variant = variants[variantIndex];
        if (!variant || variant.sku !== line.sku) {
          throw new Error(`${line.name} is no longer available.`);
        }
        if (variant.stock < line.quantity) {
          throw new Error(
            `${line.name} (${line.color}/${line.size}) only has ${variant.stock} left.`
          );
        }

        // Re-resolve price from the fresh read too (not the initial scan) —
        // belt-and-suspenders against a price change between scan and read.
        const authoritativePrice = freshData.salePrice ?? freshData.price;
        subtotalLines.push({ ...line, unitPrice: authoritativePrice });

        variants[variantIndex] = { ...variant, stock: variant.stock - line.quantity };
        writes.push({ ref: productRef, variants });
      }

      // ---- Coupon (server-side re-validation, same transaction) ----
      const subtotal = subtotalLines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
      let discount = 0;
      let couponRef: FirebaseFirestore.DocumentReference | null = null;
      let couponData: FirebaseFirestore.DocumentData | null = null;

      if (input.couponCode) {
        const couponQuery = await db
          .collection("coupons")
          .where("code", "==", input.couponCode.trim().toUpperCase())
          .limit(1)
          .get();
        const couponDoc = couponQuery.docs[0];
        if (couponDoc) {
          const freshCoupon = await tx.get(couponDoc.ref);
          const data = freshCoupon.data();
          if (
            data &&
            data.active &&
            (!data.expiresAt || new Date(data.expiresAt).getTime() >= Date.now()) &&
            (data.timesUsed ?? 0) < (data.usageLimit ?? Infinity) &&
            subtotal >= (data.minOrderAmount ?? 0)
          ) {
            discount =
              data.type === "percentage" ? Math.round((subtotal * data.value) / 100) : data.value;
            couponRef = couponDoc.ref;
            couponData = data;
          }
        }
      }

      const shipping = subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
      const total = Math.max(0, subtotal - discount + shipping);

      // ---- 2. WRITE PHASE ----
      const now = new Date().toISOString();
      const orderNumber = `TRN-${Math.floor(10000 + Math.random() * 89999)}-PK`;
      const orderRef = db.collection("orders").doc();

      const orderData: Omit<Order, "id"> & { id: string } = {
        id: orderRef.id,
        orderNumber,
        customerId: "guest", // TODO: pass the authenticated uid once checkout requires sign-in
        items: subtotalLines,
        subtotal,
        discount,
        shipping,
        total,
        paymentMethod: input.paymentMethod,
        paymentStatus: "pending",
        shippingAddress: input.shippingAddress,
        status: "confirmed",
        createdAt: now,
        updatedAt: now,
      };

      tx.set(orderRef, orderData);
      for (const w of writes) {
        tx.update(w.ref, { variants: w.variants, updatedAt: FieldValue.serverTimestamp() });
      }
      if (couponRef && couponData) {
        tx.update(couponRef, { timesUsed: (couponData.timesUsed ?? 0) + 1 });
      }

      return orderData;
    });

    return { ok: true, order: order as Order };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong placing your order.";
    return { ok: false, error: message };
  }
}
