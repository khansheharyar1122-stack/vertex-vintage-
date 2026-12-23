import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories } from "@/lib/categories";
import { getReduced } from "@/lib/products";
import { hideWhenEmpty } from "@/lib/seo";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Vintage Clothing Sale UK",
    description: "Vintage clothing that was on sale here at a higher price first. One of each, measured and graded, with UK delivery.",
    alternates: { canonical: "/sale" },
    ...hideWhenEmpty((await getReduced()).length),
  };
}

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
