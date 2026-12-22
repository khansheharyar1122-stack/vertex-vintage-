import { collection, getDocsFromServer } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured, readFailed } from "./firebase/client";
import type { Category, Product } from "@/types";

// The house categories. They need no setup: each one appears on the storefront
// only while it has stock. A Firestore `categories/{slug}` document overrides
// the matching entry here or adds a new category.
export const CATEGORY_PRESETS: Category[] = [
  ["vintage-tees", "Vintage Tees", "Graphic, band, sport and plain tees."],
  ["sweatshirts-hoodies", "Sweatshirts & Hoodies", "Crewnecks, zip-ups and hoodies."],
  ["jackets", "Jackets", "Outerwear, from workwear to track tops."],
  ["trousers-denim", "Trousers & Denim", "Jeans, cargos, cords and tailored trousers."],
  ["sportswear", "Sportswear", "Jerseys, shell suits and training wear."],
  ["unique-finds", "Unique Finds", "Pieces that don’t fit anywhere else."],
].map(([slug, title, description], i) => ({
  slug,
  title,
  description,
  active: true,
  sort: (i + 1) * 10,
}));

export function mergeCategories(stored: Category[]): Category[] {
  const bySlug = new Map(CATEGORY_PRESETS.map((c) => [c.slug, c]));
  for (const c of stored) bySlug.set(c.slug, c);
  return Array.from(bySlug.values()).sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title));
}

export async function getCategories(): Promise<Category[]> {
  if (!isFirebaseConfigured) return CATEGORY_PRESETS;
  try {
    const snap = await getDocsFromServer(collection(getFirebaseDb(), "categories"));
    return mergeCategories(
      snap.docs.map((d) => ({
        slug: d.id,
        title: d.data().title ?? d.id,
        description: d.data().description ?? "",
        active: d.data().active !== false,
        sort: Number(d.data().sort ?? 999),
      }))
    );
  } catch (err) {
    return readFailed("categories", err, CATEGORY_PRESETS);
  }
}

export interface StockedCategory extends Category {
  count: number;
  cover: string | null;
}

/** Categories that have something in them right now. */
export function stockedCategories(categories: Category[], products: Product[]): StockedCategory[] {
  return categories
    .filter((c) => c.active)
    .map((c) => {
      const items = products.filter((p) => p.category === c.slug);
      return { ...c, count: items.length, cover: items[0]?.images[0]?.url ?? null };
    })
    .filter((c) => c.count > 0);
}
