import type { MetadataRoute } from "next";
import { getCategories, stockedCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  return [
    ...["", "/products", "/new-drops", "/collections", "/sale"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "daily" as const })),
    ...["/about", "/reviews", "/contact", "/shipping", "/returns", "/privacy", "/terms"].map((p) => ({ url: `${SITE_URL}${p}` })),
    ...stockedCategories(categories, products).map((c) => ({ url: `${SITE_URL}/category/${c.slug}`, changeFrequency: "daily" as const })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updatedAt, images: p.images.map((i) => i.url.replace(/&/g, "&amp;")) })),
  ];
}
