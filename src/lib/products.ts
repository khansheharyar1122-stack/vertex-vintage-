import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "./firebase/client";
import type { Product, ProductVariant } from "@/types";

// Real Firestore-backed catalog. Every function below degrades gracefully —
// if Firestore isn't configured or a read fails, it logs a warning and
// returns an empty result rather than throwing or fabricating data. Per the
// project rule: an empty/error state is always preferable to fake products.

function toIso(value: unknown, fallback: string): string {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === "string") return value;
  return fallback;
}

function mapDoc(snap: QueryDocumentSnapshot<DocumentData>): Product {
  const data = snap.data();
  const now = new Date().toISOString();
  return {
    id: snap.id,
    name: data.name ?? "",
    slug: data.slug ?? snap.id,
    description: data.description ?? "",
    category: data.category ?? "t-shirts",
    subcategory: data.subcategory ?? "",
    images: Array.isArray(data.images) ? data.images : [],
    price: Number(data.price ?? 0),
    salePrice: data.salePrice != null ? Number(data.salePrice) : null,
    discountPercent: data.discountPercent != null ? Number(data.discountPercent) : null,
    sku: data.sku ?? "",
    status: data.status ?? "active",
    featured: Boolean(data.featured),
    newArrival: Boolean(data.newArrival),
    bestSeller: Boolean(data.bestSeller),
    colors: Array.isArray(data.colors) ? data.colors : [],
    sizes: Array.isArray(data.sizes) ? data.sizes : [],
    variants: Array.isArray(data.variants) ? (data.variants as ProductVariant[]) : [],
    rating: Number(data.rating ?? 0),
    reviewCount: Number(data.reviewCount ?? 0),
    createdAt: toIso(data.createdAt, now),
    updatedAt: toIso(data.updatedAt, now),
  };
}

function productsCollection() {
  return collection(getFirebaseDb(), "products");
}

/** Wraps a Firestore read so any failure (no config, offline, permission
 * error, etc.) degrades to an empty result instead of throwing into the UI
 * or — worse — falling back to fake data. */
async function safeQuery(...clauses: Parameters<typeof where>[]): Promise<Product[]> {
  if (!isFirebaseConfigured) {
    console.warn("[products] Firebase isn't configured — returning an empty catalog.");
    return [];
  }
  try {
    const constraints = clauses.map((c) => where(...c));
    const snap = await getDocs(query(productsCollection(), ...constraints));
    return snap.docs.map(mapDoc);
  } catch (err) {
    console.error("[products] Firestore read failed:", err);
    return [];
  }
}

export async function getAllProducts(): Promise<Product[]> {
  return safeQuery(["status", "==", "active"]);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isFirebaseConfigured) return null;
  try {
    const snap = await getDocs(query(productsCollection(), where("slug", "==", slug)));
    const found = snap.docs[0];
    if (!found || found.data().status !== "active") return null;
    return mapDoc(found);
  } catch (err) {
    console.error("[products] getProductBySlug failed:", err);
    return null;
  }
}

export async function getFeaturedProducts(): Promise<Product[]> {
  return safeQuery(["status", "==", "active"], ["featured", "==", true]);
}

export async function getNewArrivals(limit = 8): Promise<Product[]> {
  const products = await safeQuery(["status", "==", "active"], ["newArrival", "==", true]);
  return products.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit);
}

export async function getBestSellers(limit = 8): Promise<Product[]> {
  const products = await safeQuery(["status", "==", "active"], ["bestSeller", "==", true]);
  return products.slice(0, limit);
}

export interface ProductFilters {
  category?: string;
  subcategory?: string;
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colors?: string[];
  onSaleOnly?: boolean;
  inStockOnly?: boolean;
  sort?: "featured" | "newest" | "price-asc" | "price-desc" | "best-selling";
}

export function totalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

export function effectivePrice(product: Product): number {
  return product.salePrice ?? product.price;
}

// Firestore can only efficiently narrow by a single indexed equality clause
// here (category) before running into composite-index / multi-inequality
// limits with the rest (price range, size/color array membership, sale,
// stock, sort). Per the brief's explicit allowance: fetch the narrowest safe
// Firestore query, then apply the remaining filters/sort in-memory. This is
// fine at catalog sizes where "all active products in a category" is a
// small result set; a larger catalog would want Algolia/Typesense instead
// (see original brief's search section — deliberately not introduced here).
export async function getFilteredProducts(filters: ProductFilters): Promise<Product[]> {
  let results = filters.category
    ? await safeQuery(["status", "==", "active"], ["category", "==", filters.category])
    : await getAllProducts();

  if (filters.subcategory) {
    results = results.filter((p) => p.subcategory === filters.subcategory);
  }
  if (filters.minPrice != null) {
    results = results.filter((p) => effectivePrice(p) >= filters.minPrice!);
  }
  if (filters.maxPrice != null) {
    results = results.filter((p) => effectivePrice(p) <= filters.maxPrice!);
  }
  if (filters.sizes?.length) {
    results = results.filter((p) => p.sizes.some((s) => filters.sizes!.includes(s)));
  }
  if (filters.colors?.length) {
    results = results.filter((p) => p.colors.some((c) => filters.colors!.includes(c.name)));
  }
  if (filters.onSaleOnly) {
    results = results.filter((p) => p.salePrice != null);
  }
  if (filters.inStockOnly) {
    results = results.filter((p) => totalStock(p) > 0);
  }

  switch (filters.sort) {
    case "newest":
      results.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      break;
    case "price-asc":
      results.sort((a, b) => effectivePrice(a) - effectivePrice(b));
      break;
    case "price-desc":
      results.sort((a, b) => effectivePrice(b) - effectivePrice(a));
      break;
    case "best-selling":
      results.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
      break;
    default:
      results.sort((a, b) => Number(b.featured) - Number(a.featured));
  }

  return results;
}

// No Firestore full-text search here — same reasoning as getFilteredProducts
// above. Fetches the (small) active catalog and matches in-memory.
export async function searchProducts(query: string): Promise<Product[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = await getAllProducts();
  return all.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.subcategory.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q)
  );
}

export interface ResolvedVariant {
  product: Product;
  variant: ProductVariant;
}

/** Public/client-side lookup by SKU — used for display only (e.g. showing
 * "3 left"). NOT the trust boundary for checkout; see
 * src/lib/actions/place-order.ts, which re-resolves via the Admin SDK. */
export async function findVariantBySku(sku: string): Promise<ResolvedVariant | null> {
  if (!isFirebaseConfigured) return null;
  try {
    const snap = await getDocs(query(productsCollection(), where("sku", "==", sku)));
    for (const docSnap of snap.docs) {
      const product = mapDoc(docSnap);
      const variant = product.variants.find((v) => v.sku === sku);
      if (variant) return { product, variant };
    }
    // SKU might belong to a variant rather than the product doc itself —
    // fall back to scanning all active products.
    const all = await getAllProducts();
    for (const product of all) {
      const variant = product.variants.find((v) => v.sku === sku);
      if (variant) return { product, variant };
    }
    return null;
  } catch (err) {
    console.error("[products] findVariantBySku failed:", err);
    return null;
  }
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!isFirebaseConfigured) return null;
  try {
    const snap = await getDoc(doc(productsCollection(), id));
    if (!snap.exists()) return null;
    return mapDoc(snap as QueryDocumentSnapshot<DocumentData>);
  } catch (err) {
    console.error("[products] getProductById failed:", err);
    return null;
  }
}
