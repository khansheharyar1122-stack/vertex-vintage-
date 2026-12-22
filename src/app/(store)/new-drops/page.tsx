import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getNewDrops } from "@/lib/products";
import { NEW_DROP_DAYS } from "@/lib/site";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New drops",
  description: "The latest one-off vintage pieces to land at Vertex Vintage.",
  alternates: { canonical: "/new-drops" },
};

export default async function NewDropsPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const [products, categories] = await Promise.all([getNewDrops(), getCategories()]);
  return (
    <ProductListing
      title="New drops"
      description={`Added in the last ${NEW_DROP_DAYS} days.`}
      products={products}
      categories={categories}
      params={await searchParams}
      basePath="/new-drops"
    />
  );
}
