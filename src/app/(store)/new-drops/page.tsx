import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getNewDrops } from "@/lib/products";
import { hideWhenEmpty } from "@/lib/seo";
import { NEW_DROP_DAYS } from "@/lib/site";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "New Vintage Clothing: Latest Drops",
    description: `Vintage clothing added in the last ${NEW_DROP_DAYS} days. One of each, measured and graded, with UK delivery. When a piece sells, it’s gone.`,
    alternates: { canonical: "/new-drops" },
    ...hideWhenEmpty((await getNewDrops()).length),
  };
}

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
