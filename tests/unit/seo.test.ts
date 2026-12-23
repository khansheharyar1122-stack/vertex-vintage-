import { describe, expect, it } from "vitest";
import { GUIDES, guideBySlug } from "@/content/guides";
import { CATEGORY_PRESETS } from "@/lib/categories";
import { toProduct } from "@/lib/products";
import { categorySeo, feedTitle, hideWhenEmpty, productDescription, productJsonLd, productTitle, shippingDetails } from "@/lib/seo";

const piece = (x: object = {}) =>
  toProduct("1", { slug: "track-top", sku: "VV-1", title: "Navy Track Top", brand: "Adidas", sizeLabel: "L", colour: "Navy", condition: "Very Good", pricePence: 3500, description: "Zip-up track top.", measurements: { chest: 58 }, images: [{ url: "https://x/1.jpg", path: "1" }], stockStatus: "available", ...x });
const method = (pricePence: number, active = true) => ({ id: "a", name: "Tracked", estimate: "", pricePence, active });
const none = { shippingMethods: [], freeShippingOverPence: null };

describe("product search text", () => {
  it("adds the maker and size only when the title lacks them", () => {
    expect(productTitle(piece())).toBe("Adidas Navy Track Top, Size L");
    expect(productTitle(piece({ title: "Adidas Track Top L" }))).toBe("Adidas Track Top L");
    expect(feedTitle(piece())).toBe("Adidas Navy Track Top, Size L");
    expect(feedTitle(piece({ title: "Track Top" }))).toBe("Adidas Track Top, Navy, Size L");
  });
  it("says so when a piece has sold, and stops quoting a price", () => {
    const sold = piece({ stockStatus: "delivered" });
    expect(productTitle(sold)).toMatch(/\(Sold\)$/);
    expect(productDescription(sold)).toMatch(/^Sold\./);
    expect(productDescription(sold)).not.toContain("£");
  });
  it("keeps descriptions short enough to show", () => {
    expect(productDescription(piece({ description: "word ".repeat(80) })).length).toBeLessThanOrEqual(158);
  });
});

describe("product structured data", () => {
  const offer = (x: object, s = none) => productJsonLd(piece(x), s).offers;
  it("never calls a held or sold piece in stock", () => {
    expect(offer({}).availability).toMatch(/InStock$/);
    expect(offer({ stockStatus: "reserved", reservedUntil: "2999-01-01T00:00:00Z" }).availability).toMatch(/OutOfStock$/);
    expect(offer({ stockStatus: "reserved", reservedUntil: "2020-01-01T00:00:00Z" }).availability).toMatch(/\/InStock$/);
    for (const stockStatus of ["sold", "dispatched", "delivered"]) expect(offer({ stockStatus }).availability).toMatch(/SoldOut$/);
  });
  it("only states a delivery price the owner has set", () => {
    expect(shippingDetails(none, 3500)).toBeNull();
    expect(shippingDetails({ shippingMethods: [method(100, false)], freeShippingOverPence: null }, 3500)).toBeNull();
    expect(shippingDetails({ shippingMethods: [method(499), method(395)], freeShippingOverPence: 5000 }, 3500)?.shippingRate.value).toBe("3.95");
    expect(shippingDetails({ shippingMethods: [method(395)], freeShippingOverPence: 3500 }, 3500)?.shippingRate.value).toBe("0.00");
  });
});

describe("categories", () => {
  it("has its own wording for each house category", () => {
    const seo = CATEGORY_PRESETS.map((c) => categorySeo(c, c));
    expect(new Set(seo.map((s) => s.title)).size).toBe(CATEGORY_PRESETS.length);
    expect(new Set(seo.map((s) => s.description)).size).toBe(CATEGORY_PRESETS.length);
    for (const s of seo) for (const g of s.guides) expect(guideBySlug(g), g).toBeTruthy();
  });
  it("uses the owner's words once they change them", () => {
    const preset = CATEGORY_PRESETS[2];
    expect(categorySeo({ ...preset, title: "Coats" }, preset).title).toBe("Vintage Coats UK");
    expect(categorySeo({ ...preset, description: "Only leather." }, preset).description).toContain("Only leather.");
  });
  it("hides empty shelves", () => {
    expect(hideWhenEmpty(0)).toEqual({ robots: { index: false, follow: true } });
    expect(hideWhenEmpty(1)).toEqual({});
  });
});

it("gives every guide its own address, title, description and sources", () => {
  for (const k of ["slug", "title", "metaTitle", "description"] as const) expect(new Set(GUIDES.map((g) => g[k])).size).toBe(GUIDES.length);
  for (const g of GUIDES) {
    expect(g.slug).toMatch(/^[a-z0-9-]+$/);
    expect(g.description.length).toBeLessThanOrEqual(165);
    expect(g.sources.length).toBeGreaterThan(0);
  }
});
