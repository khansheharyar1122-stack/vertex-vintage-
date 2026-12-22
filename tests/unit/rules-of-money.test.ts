import { describe, expect, it } from "vitest";
import { formatGBP, parsePounds, slugify } from "@/lib/format";
import { filterProducts, matchesSearch, sizesIn, toProduct } from "@/lib/products";
import { applyCoupon, shippingCost } from "@/lib/pricing";
import { effectiveStock } from "@/lib/stock";
import { mergeCategories, stockedCategories } from "@/lib/categories";
import {
  checkoutSchema,
  normalisePostcode,
  normaliseUkPhone,
  productSchema,
  publishProblems,
  settingsSchema,
} from "@/lib/validation";
import type { Coupon } from "@/types";

describe("UK details", () => {
  it.each([
    ["m1 1ae", "M1 1AE"],
    ["SW1A1AA", "SW1A 1AA"],
    ["ec1a 1bb", "EC1A 1BB"],
    [" B33 8TH ", "B33 8TH"],
    ["bt1 5gs", "BT1 5GS"],
  ])("accepts postcode %s", (raw, clean) => expect(normalisePostcode(raw)).toBe(clean));

  it.each(["", "12345", "90210", "M1", "ZZZ 1AA", "M1 1A1", "JE2 3AB", "GY1 1AA", "IM1 1AA", "D02 AF30"])(
    "refuses postcode %s",
    (raw) => expect(normalisePostcode(raw)).toBeNull()
  );

  it.each([
    ["07700 900123", "+447700900123"],
    ["+44 (0)20 7946 0958", "+442079460958"],
    ["0044 7700 900123", "+447700900123"],
  ])("accepts phone %s", (raw, clean) => expect(normaliseUkPhone(raw)).toBe(clean));

  it.each(["", "12345", "+1 202 555 0100", "+92 300 1234567", "0800"])("refuses phone %s", (raw) =>
    expect(normaliseUkPhone(raw)).toBeNull()
  );
});

describe("money", () => {
  it("formats pounds", () => {
    expect(formatGBP(2500)).toBe("£25");
    expect(formatGBP(2550)).toBe("£25.50");
    expect(formatGBP(123456)).toBe("£1,234.56");
  });
  it("parses pounds without float errors", () => {
    expect(parsePounds("19.99")).toBe(1999);
    expect(parsePounds("£1,250")).toBe(125000);
    expect(parsePounds("4.1")).toBe(410);
    for (const bad of ["", "-1", "1.999", "abc", "1e3"]) expect(parsePounds(bad)).toBeNull();
  });

  const coupon: Coupon = {
    code: "TEN", type: "percentage", value: 10, minOrderPence: 2000,
    expiresAt: null, usageLimit: 5, timesUsed: 0, active: true,
  };
  it("applies coupons", () => {
    expect(applyCoupon(coupon, 4500)).toEqual({ ok: true, discountPence: 450 });
    expect(applyCoupon({ ...coupon, type: "fixed", value: 9000 }, 4500)).toEqual({ ok: true, discountPence: 4500 });
    expect(applyCoupon(coupon, 1999)).toEqual({ ok: false, reason: "minimum" });
    expect(applyCoupon({ ...coupon, timesUsed: 5 }, 4500)).toEqual({ ok: false, reason: "used_up" });
    expect(applyCoupon({ ...coupon, expiresAt: "2020-01-01T00:00:00Z" }, 4500)).toEqual({ ok: false, reason: "expired" });
    expect(applyCoupon({ ...coupon, active: false }, 4500)).toEqual({ ok: false, reason: "invalid" });
    expect(applyCoupon(null, 4500)).toEqual({ ok: false, reason: "invalid" });
  });
  it("charges shipping until the free threshold", () => {
    const m = { id: "a", name: "A", estimate: "", pricePence: 395, active: true };
    expect(shippingCost(m, 9999, { freeShippingOverPence: 10000 })).toBe(395);
    expect(shippingCost(m, 10000, { freeShippingOverPence: 10000 })).toBe(0);
    expect(shippingCost(m, 99999, { freeShippingOverPence: null })).toBe(395);
  });
});

describe("catalogue", () => {
  const p = (id: string, x: object) => toProduct(id, { publication: "published", ...x });
  const all = [
    p("a", { title: "Carhartt Detroit Jacket", brand: "Carhartt", category: "jackets", audience: "men", sizeLabel: "XL", pricePence: 9000, condition: "Good", publishedAt: "2026-01-01" }),
    p("b", { title: "Band Tee", category: "vintage-tees", audience: "unisex", sizeLabel: "M", pricePence: 2500, condition: "Excellent", publishedAt: "2026-02-01" }),
    p("c", { title: "Silk Shirt", category: "unique-finds", audience: "women", sizeLabel: "10", pricePence: 3000, condition: "Very Good", publishedAt: "2026-03-01", stockStatus: "reserved", reservedUntil: "2999-01-01T00:00:00Z" }),
  ];
  const ids = (f: Parameters<typeof filterProducts>[1]) => filterProducts(all, f).map((x) => x.id);

  it("filters and sorts", () => {
    expect(ids({})).toEqual(["c", "b", "a"]);
    expect(ids({ audience: "men" })).toEqual(["b", "a"]);
    expect(ids({ sizes: ["M", "10"] })).toEqual(["c", "b"]);
    expect(ids({ conditions: ["Good"] })).toEqual(["a"]);
    expect(ids({ minPence: 2600, maxPence: 5000 })).toEqual(["c"]);
    expect(ids({ availableOnly: true })).toEqual(["b", "a"]);
    expect(ids({ sort: "price-asc" })).toEqual(["b", "c", "a"]);
  });
  it("orders sizes sensibly", () => expect(sizesIn(all)).toEqual(["M", "XL", "10"]));
  it("matches every search word", () => {
    expect(matchesSearch(all[0], "carhartt xl")).toBe(true);
    expect(matchesSearch(all[0], "carhartt tee")).toBe(false);
  });
  it("frees a lapsed hold", () => {
    expect(effectiveStock({ stockStatus: "reserved", reservedUntil: "2020-01-01T00:00:00Z" })).toBe("available");
    expect(effectiveStock({ stockStatus: "reserved", reservedUntil: "2999-01-01T00:00:00Z" })).toBe("reserved");
    expect(effectiveStock({ stockStatus: "sold", reservedUntil: null })).toBe("sold");
  });
  it("shows only categories with stock that are switched on", () => {
    expect(stockedCategories(mergeCategories([]), all).map((c) => c.slug)).toEqual(["vintage-tees", "jackets", "unique-finds"]);
    const off = mergeCategories([{ slug: "jackets", title: "Jackets", description: "", active: false, sort: 1 }]);
    expect(stockedCategories(off, all).map((c) => c.slug)).not.toContain("jackets");
  });
  it("makes safe slugs", () => expect(slugify("Levi’s 501® & Co — 90s!")).toBe("levis-501-and-co-90s"));
});

describe("schemas", () => {
  const checkout = {
    productIds: ["a"],
    customer: { name: "Sam", email: "SAM@example.com", phone: "07700900123" },
    shippingAddress: { line1: "1 High St", city: "Leeds", postcode: "ls1 4ap", country: "GB" as const },
    shippingMethodId: "std", paymentMethod: "cod" as const, expectedTotalPence: 100,
  };
  it("normalises a good checkout", () => {
    const r = checkoutSchema.parse(checkout);
    expect(r.customer.email).toBe("sam@example.com");
    expect(r.shippingAddress.postcode).toBe("LS1 4AP");
  });
  it("refuses other countries, repeats, unknown payment and bad ids", () => {
    const bad = (x: object) => expect(checkoutSchema.safeParse({ ...checkout, ...x }).success).toBe(false);
    bad({ shippingAddress: { ...checkout.shippingAddress, country: "FR" } });
    bad({ productIds: ["a", "a"] });
    bad({ productIds: ["../x"] });
    bad({ productIds: [] });
    bad({ paymentMethod: "free" });
  });

  const draft = {
    title: "Tee", description: "", brand: "", category: "vintage-tees", audience: "unisex", sizeLabel: "",
    colour: "", measurements: {}, condition: "Good", flaws: [], pricePence: 0, images: [], publication: "draft", featured: false,
  };
  it("lets drafts be incomplete but lists what publishing needs", () => {
    const r = productSchema.parse(draft);
    expect(publishProblems(r)).toHaveLength(5);
  });
  it("refuses other condition labels and unknown measurements", () => {
    expect(productSchema.safeParse({ ...draft, condition: "Mint" }).success).toBe(false);
    expect(productSchema.safeParse({ ...draft, measurements: { neck: 10 } }).success).toBe(false);
  });
  it("refuses script links in settings", () => {
    const base = { announcement: "", heroImage: null, contactEmail: "", contactPhone: "", tiktok: "", shippingMethods: [], freeShippingOverPence: null, codEnabled: false, codMaxPence: null, legalName: "", legalAddress: "", companyNumber: "", vatNumber: "" };
    expect(settingsSchema.safeParse({ ...base, instagram: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, instagram: "https://instagram.com/x" }).success).toBe(true);
  });
});
