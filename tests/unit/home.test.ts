import { describe, expect, it } from "vitest";
import { DEFAULT_HOME, brandsIn, homeOf, newSection, piecesFor, railPieces, stillOn } from "@/lib/home";
import { earlierPrice, recordPrice } from "@/lib/price-history";
import { toProduct } from "@/lib/products";
import { summarise } from "@/lib/review-rules";
import { homeSchema, reviewSchema } from "@/lib/validation";

const piece = (id: string, extra: object = {}) => toProduct(id, { title: id, pricePence: 3000, publication: "published", publishedAt: "2026-01-01T00:00:00Z", ...extra });

describe("crossed-out prices", () => {
  const before = { prices: [], pricePence: 5000, publication: "published" as const, publishedAt: "2026-01-01", createdAt: "2025-12-31" };

  it("come only from a price the piece was published at", () => {
    const prices = recordPrice(before, { pricePence: 3500, publication: "published" }, "2026-02-01");
    expect(earlierPrice(prices, 3500)).toEqual({ pence: 5000, from: "2026-01-01", to: "2026-02-01" });
    expect(earlierPrice(recordPrice(null, { pricePence: 3500, publication: "published" }, "2026-02-01"), 3500)).toBeNull();
  });
  it("ignore prices tried out in a draft", () => {
    const draft = recordPrice({ ...before, publication: "draft" }, { pricePence: 9000, publication: "draft" }, "2026-01-05");
    expect(draft).toEqual([]);
  });
  it("go when the price rises above them, and stay put when nothing changes", () => {
    const prices = recordPrice(before, { pricePence: 3500, publication: "published" }, "2026-02-01");
    expect(earlierPrice(recordPrice({ ...before, prices }, { pricePence: 6000, publication: "published" }, "2026-03-01"), 6000)).toBeNull();
    expect(recordPrice({ ...before, prices }, { pricePence: 3500, publication: "published" }, "2026-03-01")).toBe(prices);
  });
  it("use the latest higher price, not the highest ever", () => {
    const prices = [{ pence: 5000, from: "a" }, { pence: 4000, from: "b" }, { pence: 3000, from: "c" }];
    expect(earlierPrice(prices, 3000)?.pence).toBe(4000);
  });
});

describe("homepage", () => {
  const products = [piece("a"), piece("b", { featured: true, brand: "Nike" }), piece("c", { wasPence: 4000, brand: "nike " }), piece("d", { pricePence: 1500, category: "jackets" })];
  const from = (extra: object) => piecesFor({ ...newSection("pieces", "x"), ...extra }, products).map((p) => p.id);

  it("fills a row from each source", () => {
    expect(from({ source: "sale" })).toEqual(["c"]);
    expect(from({ source: "featured" })).toEqual(["b"]);
    expect(from({ source: "under", maxPence: 2000 })).toEqual(["d"]);
    expect(from({ source: "category", category: "jackets" })).toEqual(["d"]);
    expect(from({ source: "new", limit: 2 })).toEqual(["a", "b"]);
  });
  it("keeps the picked order and drops pieces that have sold", () => {
    expect(from({ source: "picked", productIds: ["d", "gone", "a"] })).toEqual(["d", "a"]);
  });
  it("hangs featured pieces first unless the owner chose", () => {
    expect(railPieces(DEFAULT_HOME, products)[0].id).toBe("b");
    expect(railPieces({ ...DEFAULT_HOME, productIds: ["d"] }, products).map((p) => p.id)).toEqual(["d"]);
  });
  it("counts one brand once, however it was typed", () => {
    expect(brandsIn(products)).toEqual([{ name: "Nike", count: 2 }]);
  });
  it("ends an offer after its last UK day", () => {
    expect(stillOn("2026-07-01", Date.parse("2026-07-01T22:30:00Z"))).toBe(true);
    expect(stillOn("2026-07-01", Date.parse("2026-07-01T23:30:00Z"))).toBe(false);
    expect(stillOn("")).toBe(true);
  });
  it("starts from a homepage that passes its own checks", () => {
    const save = (home: object) => homeSchema.safeParse({ announcement: "", announcementHref: "", heroImage: null, home });
    expect(save(DEFAULT_HOME).success).toBe(true);
    expect(homeOf({ home: null })).toBe(DEFAULT_HOME);
    expect(save({ ...DEFAULT_HOME, href: "javascript:alert(1)" }).success).toBe(false);
    expect(save({ ...DEFAULT_HOME, href: "//evil.example" }).success).toBe(false);
  });
});

describe("reviews", () => {
  it("average every score, low ones included", () => {
    expect(summarise([{ rating: 5 }, { rating: 5 }, { rating: 1 }])).toEqual({ count: 3, average: 3.7 });
    expect(summarise([])).toEqual({ count: 0, average: 0 });
  });
  it("need a score and some words", () => {
    const ok = { rating: 1, name: "Sam", text: "Not what I expected." };
    expect(reviewSchema.safeParse(ok).success).toBe(true);
    expect(reviewSchema.safeParse({ ...ok, rating: 0 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...ok, rating: 6 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...ok, text: "meh" }).success).toBe(false);
  });
});
