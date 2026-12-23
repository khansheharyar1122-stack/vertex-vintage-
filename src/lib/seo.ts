import type { Category, Product, StoreSettings } from "@/types";
import { formatGBP } from "./format";
import { SITE_NAME, SITE_URL } from "./site";
import { effectiveStock } from "./stock";

// What search engines are told. Everything here comes from the shop's own data
// and published policies, so it can never promise more than the pages do.

interface CategorySeo {
  /** The <title>, without the shop name. */
  title: string;
  description: string;
  about: string[];
  /** Guides that help with this kind of piece. */
  guides: string[];
}

const CATEGORY_SEO: Record<string, CategorySeo> = {
  "vintage-tees": {
    title: "Vintage T-Shirts UK: Graphic, Band and Sports Tees",
    description: "Vintage T-shirts, one of each. Every tee is measured pit to pit in centimetres and inches, graded for condition and delivered in the UK.",
    about: [
      "Two tees marked Large can differ by several centimetres, more so once they’ve been washed for years. Go by the pit to pit and length on each page, not the letter on the label. For an oversized fit, look for a pit to pit a few centimetres wider than a tee you already own.",
      "Fading and fine cracks in a print are part of how old cotton looks. Stains, holes and repairs are listed under Condition.",
    ],
    guides: ["how-to-tell-if-a-t-shirt-is-vintage", "how-to-measure-clothes"],
  },
  "sweatshirts-hoodies": {
    title: "Vintage Sweatshirts and Hoodies UK",
    description: "Vintage crewnecks, zip-ups and hoodies, one of each. Real measurements, honest condition grades and UK delivery on every piece.",
    about: [
      "Many older sweatshirts are cut wide and short, so length matters as much as chest. Compare both with a sweatshirt you like the fit of.",
      "Cuffs, hems and elbows wear first. If the ribbing is loose or there’s a mark, you’ll find it under Condition.",
    ],
    guides: ["how-to-measure-clothes", "how-to-wash-vintage-clothes"],
  },
  jackets: {
    title: "Vintage Jackets UK: Track, Denim and Workwear",
    description: "Vintage jackets, one of each, from track tops to workwear. Chest, length and sleeve measured flat, flaws listed, delivered in the UK.",
    about: [
      "A jacket goes over other clothes, so measure one you already wear over a hoodie and compare that. Sleeve and shoulder are listed where the cut allows a fair measurement. Raglan sleeves have no shoulder seam to measure from.",
      "Zips, poppers, linings and cuffs are what to check on an old jacket. If one is worn or replaced, the page says so.",
    ],
    guides: ["how-to-measure-clothes", "vintage-condition-grades"],
  },
  "trousers-denim": {
    title: "Vintage Jeans and Trousers UK: Denim, Cargos and Cords",
    description: "Vintage jeans, cargos, cords and trousers, one of each. Waist, rise, inside leg and hem measured flat, not just the size on the label.",
    about: [
      "The waist printed on old jeans is often not the waist you’ll measure. Denim shrinks, stretches and gets altered. Double our flat waist figure and compare it with a pair that fits.",
      "Rise decides where they sit. A longer front rise sits higher on the body, and the waist needs to fit you there, not at the hip.",
    ],
    guides: ["vintage-sizing", "how-to-measure-clothes"],
  },
  sportswear: {
    title: "Vintage Sportswear UK: Jerseys, Shell Suits and Training Wear",
    description: "Vintage sportswear, one of each: jerseys, shell suits and training tops. Measured flat, graded for condition and delivered in the UK.",
    about: [
      "Sports kit was cut for different sports and different layers, so the same size can fit very differently from one piece to the next. The measurements on the page are the ones to trust.",
      "Heat is the enemy of printed numbers, badges and nylon. Wash cool, inside out, and keep the iron and the tumble dryer away.",
    ],
    guides: ["how-to-wash-vintage-clothes", "vintage-sizing"],
  },
  "unique-finds": {
    title: "Unique Vintage Finds UK: One-Off Pieces",
    description: "One-off vintage that doesn’t fit anywhere else. Each piece is measured, graded and photographed, flaws included. Delivered in the UK.",
    about: ["Some pieces don’t belong in a category. They’re measured and graded the same way as everything else."],
    guides: ["what-counts-as-vintage", "vintage-condition-grades"],
  },
};

/** The owner's own wording wins once they've changed a category's description. */
export function categorySeo(c: Category, preset?: Category): CategorySeo {
  const known = CATEGORY_SEO[c.slug];
  const renamed = !preset || preset.title !== c.title;
  const rewritten = !preset || preset.description !== c.description;
  return {
    title: known && !renamed ? known.title : /vintage/i.test(c.title) ? `${c.title} UK` : `Vintage ${c.title} UK`,
    description:
      known && !rewritten && !renamed ? known.description : `${c.description} One-off vintage pieces, measured and graded, delivered in the UK.`.trim(),
    about: known?.about ?? [],
    guides: known?.guides ?? ["how-to-measure-clothes", "vintage-condition-grades"],
  };
}

const named = (p: Pick<Product, "brand" | "title">) =>
  p.brand && !p.title.toLowerCase().includes(p.brand.toLowerCase()) ? `${p.brand} ${p.title}` : p.title;

const mentions = (title: string, word: string) => new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i").test(title);

export const isGone = (p: Product) => !["available", "reserved"].includes(effectiveStock(p));

/** What a piece is called in search: maker, piece and size, since that is what people check first. */
export function productTitle(p: Product): string {
  const base = named(p);
  const sized = p.sizeLabel && !mentions(base, p.sizeLabel) ? `${base}, Size ${p.sizeLabel}` : base;
  return isGone(p) ? `${sized} (Sold)` : sized;
}

const clip = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);

export function productDescription(p: Product): string {
  const chest = p.measurements.chest;
  const facts = isGone(p)
    ? `Sold. This was a one-off, size ${p.sizeLabel}, ${p.condition.toLowerCase()} condition.`
    : `Size ${p.sizeLabel}${chest ? `, ${chest} cm pit to pit` : ""}, ${p.condition.toLowerCase()} condition, ${formatGBP(p.pricePence)}.`;
  return clip(`${facts} ${p.description}`.replace(/\s+/g, " ").trim(), 158);
}

/** Feed titles also carry colour, because shoppers can't see the page yet. */
export function feedTitle(p: Product): string {
  const base = named(p);
  const extra = [p.colour, p.sizeLabel && `Size ${p.sizeLabel}`].filter((x) => x && !mentions(base, x.replace(/^Size /, "")));
  return clip([base, ...extra].join(", "), 150);
}

/** Mirrors /returns. Change both together. */
export const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "GB",
  returnPolicyCountry: "GB",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 14,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  refundType: "https://schema.org/FullRefund",
  merchantReturnLink: `${SITE_URL}/returns`,
};

export const STORE_ID = `${SITE_URL}/#store`;

/** The cheapest way to have this piece delivered. Null until delivery prices are set. */
export function shippingDetails(s: Pick<StoreSettings, "shippingMethods" | "freeShippingOverPence">, pricePence: number) {
  const prices = s.shippingMethods.filter((m) => m.active).map((m) => m.pricePence);
  if (!prices.length) return null;
  const pence = s.freeShippingOverPence != null && pricePence >= s.freeShippingOverPence ? 0 : Math.min(...prices);
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: (pence / 100).toFixed(2), currency: "GBP" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "GB" },
  };
}

export function productJsonLd(p: Product, settings: Pick<StoreSettings, "shippingMethods" | "freeShippingOverPence">) {
  const url = `${SITE_URL}/products/${p.slug}`;
  const shipping = shippingDetails(settings, p.pricePence);
  const stock = effectiveStock(p);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: named(p),
    description: p.description || productDescription(p),
    sku: p.sku,
    image: p.images.map((i) => i.url),
    url,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.colour ? { color: p.colour } : {}),
    size: p.sizeLabel,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "GBP",
      price: (p.pricePence / 100).toFixed(2),
      itemCondition: "https://schema.org/UsedCondition",
      // On hold can't be bought right now, which is what the feed says too.
      availability: `https://schema.org/${stock === "available" ? "InStock" : stock === "reserved" ? "OutOfStock" : "SoldOut"}`,
      seller: { "@type": "OnlineStore", "@id": STORE_ID, name: SITE_NAME },
      hasMerchantReturnPolicy: RETURN_POLICY,
      ...(shipping ? { shippingDetails: shipping } : {}),
    },
  };
}

export const breadcrumbJsonLd = (trail: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: `${SITE_URL}${x.path}` })),
});

/** An empty shelf is no use to someone arriving from a search, so it waits until there is stock. */
export const hideWhenEmpty = (count: number) => (count ? {} : { robots: { index: false, follow: true } });
