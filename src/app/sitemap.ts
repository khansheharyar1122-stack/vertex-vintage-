import type { MetadataRoute } from "next";
import { getCategories, stockedCategories } from "@/lib/categories";
import { GUIDES } from "@/content/guides";
import { getShopProducts } from "@/lib/products";
import { SITE_URL } from "@/lib/site";
import { isNewDrop, isReduced } from "@/lib/stock";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  // Only pages that search engines are allowed to keep: empty shelves are left out.
  const shelves = [
    "",
    "/products",
    "/collections",
    ...(products.some((p) => isNewDrop(p)) ? ["/new-drops"] : []),
    ...(products.some(isReduced) ? ["/sale"] : []),
  ];
  return [
    ...shelves.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "daily" as const })),
    ...["/about", "/reviews", "/contact", "/shipping", "/returns", "/privacy", "/terms"].map((p) => ({ url: `${SITE_URL}${p}` })),
    { url: `${SITE_URL}/guides` },
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: g.updated })),
    ...stockedCategories(categories, products).map((c) => ({ url: `${SITE_URL}/category/${c.slug}`, changeFrequency: "daily" as const })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updatedAt, images: p.images.map((i) => i.url.replace(/&/g, "&amp;")) })),
  ];
}
