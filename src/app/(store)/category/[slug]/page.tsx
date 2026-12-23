import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Category } from "@/types";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { CATEGORY_PRESETS, getCategories, stockedCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";
import { categorySeo, hideWhenEmpty } from "@/lib/seo";

const find = async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug && c.active) ?? null;
const seoFor = (c: Category) => categorySeo(c, CATEGORY_PRESETS.find((p) => p.slug === c.slug));

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [category, products] = await Promise.all([find(slug), getShopProducts()]);
  if (!category) return {};
  const { title, description } = seoFor(category);
  return {
    title,
    description,
    alternates: { canonical: `/category/${category.slug}` },
    ...hideWhenEmpty(products.filter((p) => p.category === slug).length),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<ListingParams>;
}) {
  const category = await find((await params).slug);
  if (!category) notFound();
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  return (
    <ProductListing
      title={category.title}
      description={category.description}
      products={products.filter((p) => p.category === category.slug)}
      browse={stockedCategories(categories, products)}
      params={await searchParams}
      basePath={`/category/${category.slug}`}
      about={seoFor(category)}
    />
  );
}
