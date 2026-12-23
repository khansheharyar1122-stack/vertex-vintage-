import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getReduced } from "@/lib/products";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sale",
  description: "One-off vintage pieces at a lower price than before.",
  alternates: { canonical: "/sale" },
};

export default async function SalePage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const [products, categories] = await Promise.all([getReduced(), getCategories()]);
  return (
    <ProductListing
      title="Sale"
      description="Each one was on sale here at the higher price first."
      products={products}
      categories={categories}
      params={await searchParams}
      basePath="/sale"
    />
  );
}
