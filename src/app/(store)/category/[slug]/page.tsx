import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

const find = async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug && c.active) ?? null;

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const category = await find((await params).slug);
  if (!category) return {};
  return {
    title: category.title,
    description: `${category.description} One-off vintage pieces, delivered across the UK.`.trim(),
    alternates: { canonical: `/category/${category.slug}` },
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
  return (
    <ProductListing
      title={category.title}
      description={category.description}
      products={await getShopProducts(category.slug)}
      params={await searchParams}
      basePath={`/category/${category.slug}`}
    />
  );
}
