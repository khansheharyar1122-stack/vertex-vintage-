import { cache } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit as limitTo,
  query,
  where,
  type QueryConstraint,
} from "firebase/firestore/lite";
import { getFirebaseDb, isFirebaseConfigured, readFailed } from "./firebase/client";
import { isAvailable, isNewDrop, isReduced } from "./stock";
import type { Audience, Condition, Product } from "@/types";

// Firestore-backed catalogue, read through the client SDK so the security
// rules always apply: a draft can't leak into the storefront. The lite
// SDK is a fraction of the size and has no local cache, so a failed read is an
// error and never looks like an empty shop.

export function toProduct(id: string, data: Record<string, unknown>): Product {
  const d = data as Partial<Product>;
  return {
    id,
    sku: d.sku ?? "",
    slug: d.slug ?? id,
    title: d.title ?? "",
    description: d.description ?? "",
    brand: d.brand ?? "",
    category: d.category ?? "",
    audience: d.audience ?? "unisex",
    sizeLabel: d.sizeLabel ?? "",
    colour: d.colour ?? "",
    measurements: d.measurements ?? {},
    condition: d.condition ?? "Good",
    flaws: d.flaws ?? [],
    pricePence: Number(d.pricePence ?? 0),
    wasPence: d.wasPence ?? null,
    prices: d.prices ?? [],
    images: d.images ?? [],
    publication: d.publication ?? "draft",
    stockStatus: d.stockStatus ?? "available",
    reservedUntil: d.reservedUntil ?? null,
    featured: Boolean(d.featured),
    publishedAt: d.publishedAt ?? null,
    createdAt: d.createdAt ?? "",
    updatedAt: d.updatedAt ?? "",
  };
}

async function readPublished(...extra: QueryConstraint[]): Promise<Product[]> {
  if (!isFirebaseConfigured) return [];
  try {
    const snap = await getDocs(
      query(
        collection(getFirebaseDb(), "products"),
        where("publication", "==", "published"),
        ...extra
      )
    );
    return snap.docs.map((d) => toProduct(d.id, d.data()));
  } catch (err) {
    return readFailed("products", err, []);
  }
}

const newestFirst = (a: Product, b: Product) =>
  (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");

/** Published pieces that are for sale or on hold in someone's checkout. */
export async function getShopProducts(): Promise<Product[]> {
  // A copy, so one caller sorting the list can't reorder it for the rest of the page.
  return [...(await readShop())];
}
/** Read once per page, however many parts of it ask. */
const readShop = cache(async () => (await readPublished(where("stockStatus", "in", ["available", "reserved"]))).sort(newestFirst));

export async function getNewDrops(): Promise<Product[]> {
  return (await getShopProducts()).filter((p) => isNewDrop(p));
}

/** Pieces showing an earlier, higher price. */
export async function getReduced(): Promise<Product[]> {
  return (await getShopProducts()).filter(isReduced);
}

/** Any published piece, sold ones included, so old links still resolve. */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  return (await readPublished(where("slug", "==", slug), limitTo(1)))[0] ?? null;
}

/** Looks pieces up one by one. Unpublished or deleted ids are left out. */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!isFirebaseConfigured || !ids.length) return [];
  const db = getFirebaseDb();
  const found = await Promise.all(
    ids.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, "products", id));
        return snap.exists() ? toProduct(snap.id, snap.data()) : null;
      } catch (err) {
        // The rules refuse drafts, which is the same as "not on sale".
        if ((err as { code?: string }).code === "permission-denied") return null;
        throw err;
      }
    })
  );
  return found.filter((p): p is Product => p !== null);
}

export type SortKey = "newest" | "price-asc" | "price-desc";

export interface ProductFilters {
  audience?: Audience;
  sizes?: string[];
  conditions?: Condition[];
  minPence?: number;
  maxPence?: number;
  availableOnly?: boolean;
  sort?: SortKey;
}

// Filters run in memory over the live shop. That is right for a one-of-one
// store, where only unsold pieces are ever loaded; a catalogue in the many
// thousands would want a search service instead.
export function filterProducts(products: Product[], f: ProductFilters): Product[] {
  const out = products.filter(
    (p) =>
      // Unisex pieces belong in both the Men and Women views.
      (!f.audience || p.audience === f.audience || p.audience === "unisex") &&
      (!f.sizes?.length || f.sizes.includes(p.sizeLabel)) &&
      (!f.conditions?.length || f.conditions.includes(p.condition)) &&
      (f.minPence == null || p.pricePence >= f.minPence) &&
      (f.maxPence == null || p.pricePence <= f.maxPence) &&
      (!f.availableOnly || isAvailable(p))
  );
  if (f.sort === "price-asc") out.sort((a, b) => a.pricePence - b.pricePence);
  else if (f.sort === "price-desc") out.sort((a, b) => b.pricePence - a.pricePence);
  else out.sort(newestFirst);
  return out;
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL"];

/** Label sizes present in this set, letter sizes first, then the rest in order. */
export function sizesIn(products: Product[]): string[] {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toUpperCase());
    return i < 0 ? SIZE_ORDER.length : i;
  };
  return Array.from(new Set(products.map((p) => p.sizeLabel).filter(Boolean))).sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b, "en", { numeric: true })
  );
}

/** Every word must appear somewhere in the piece's details. */
export function matchesSearch(p: Product, q: string): boolean {
  const haystack = [p.title, p.brand, p.category.replace(/-/g, " "), p.colour, p.sku, p.sizeLabel, p.description]
    .join(" ")
    .toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}
