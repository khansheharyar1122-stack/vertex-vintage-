import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

const find = async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug && c.active) ?? null;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const category = await find(params.slug);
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
  params: { slug: string };
  searchParams: ListingParams;
}) {
  const category = await find(params.slug);
  if (!category) notFound();
  return (
    <ProductListing
      title={category.title}
      description={category.description}
      products={await getShopProducts(category.slug)}
      params={searchParams}
      basePath={`/category/${category.slug}`}
    />
  );
}
