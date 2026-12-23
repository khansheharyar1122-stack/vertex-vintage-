import type { HomeConfig, HomeSection, PieceSource, Product, SectionType, StoreSettings } from "@/types";
import { isReduced } from "./stock";

const blank: Omit<HomeSection, "id" | "type"> = {
  on: true,
  title: "",
  text: "",
  button: "",
  href: "",
  tone: "light",
  image: null,
  source: "new",
  category: "",
  maxPence: null,
  productIds: [],
  layout: "grid",
  limit: 8,
  code: "",
  endsOn: "",
};

/** What each kind of section starts out saying. */
const STARTERS: Record<SectionType, Partial<HomeSection>> = {
  facts: {},
  pieces: { title: "Just landed", layout: "lead", limit: 9 },
  offer: { tone: "olive", button: "Shop now", href: "/products" },
  types: { title: "Shop by type", text: "A collection opens when there’s something in it." },
  spotlight: { title: "Worth a closer look", tone: "dark" },
  brands: { title: "Shop by label" },
  fit: {
    title: "Ignore the label. Check the tape.",
    text: "One vintage large fits like a small. The next fits like a tent. So we lay every piece flat, measure it, and put the numbers on its page.",
    tone: "dark",
  },
  story: { button: "About us", href: "/about" },
  reviews: { title: "From people who bought one" },
  grades: { title: "Three grades. Every flaw listed." },
};

export const newSection = (type: SectionType, id: string, extra: Partial<HomeSection> = {}): HomeSection => ({ ...blank, ...STARTERS[type], ...extra, id, type });

export const DEFAULT_HOME: HomeConfig = {
  title: "There is only one.",
  text: "Vintage streetwear, one of each. We measure it flat, write down every flaw and sell it once. When it’s gone, it’s gone.",
  button: "Shop the rail",
  href: "/products",
  productIds: [],
  saleInMenu: false,
  sections: [
    newSection("facts", "facts"),
    newSection("pieces", "landed"),
    newSection("types", "types"),
    newSection("spotlight", "spotlight"),
    newSection("pieces", "reduced", { title: "Reduced", source: "sale", layout: "row" }),
    newSection("fit", "fit"),
    newSection("reviews", "reviews"),
    newSection("brands", "brands"),
    newSection("grades", "grades"),
  ],
};

/** The saved homepage, with anything added since it was saved filled in. */
export const homeOf = (s: Pick<StoreSettings, "home">): HomeConfig =>
  s.home ? { ...DEFAULT_HOME, ...s.home, sections: s.home.sections.map((x) => ({ ...blank, ...x })) } : DEFAULT_HOME;

const picked = (ids: string[], products: Product[]) => ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
const featuredFirst = (products: Product[]) => [...products.filter((p) => p.featured), ...products.filter((p) => !p.featured)];

/** `products` is the live shop, newest first. Sold pieces drop out by themselves. */
export function piecesFor(s: Pick<HomeSection, "source" | "category" | "maxPence" | "productIds" | "limit">, products: Product[]): Product[] {
  const from: Record<PieceSource, () => Product[]> = {
    new: () => products,
    featured: () => products.filter((p) => p.featured),
    sale: () => products.filter(isReduced),
    category: () => products.filter((p) => p.category === s.category),
    under: () => products.filter((p) => s.maxPence != null && p.pricePence <= s.maxPence),
    picked: () => picked(s.productIds, products),
  };
  return from[s.source]().slice(0, s.limit);
}

/** Where "See all" goes. A hand-picked set has no page of its own. */
export const seeAllHref = (s: Pick<HomeSection, "source" | "category" | "maxPence">): string | null =>
  ({
    new: "/products",
    featured: "/products",
    sale: "/sale",
    category: `/category/${s.category}`,
    under: `/products?max=${(s.maxPence ?? 0) / 100}`,
    picked: null,
  })[s.source];

export const railPieces = (home: HomeConfig, products: Product[]) =>
  (home.productIds.length ? picked(home.productIds, products) : featuredFirst(products)).slice(0, 12);

export const spotlightPiece = (s: HomeSection, products: Product[]): Product | null =>
  picked(s.productIds, products)[0] ?? featuredFirst(products).find((p) => p.images.length && Object.keys(p.measurements).length) ?? null;

export function brandsIn(products: Product[]): { name: string; count: number }[] {
  const seen = new Map<string, { name: string; count: number }>();
  for (const { brand } of products) {
    const key = brand.trim().toLowerCase();
    if (!key) continue;
    const b = seen.get(key) ?? { name: brand.trim(), count: 0 };
    b.count++;
    seen.set(key, b);
  }
  return Array.from(seen.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Shown up to and including its last day, by the UK calendar. */
export const stillOn = (endsOn: string, now = Date.now()) =>
  !endsOn || new Date(now).toLocaleDateString("en-CA", { timeZone: "Europe/London" }) <= endsOn;
