import type { Metadata } from "next";
import { ProductListing, type ListingSearchParams } from "@/components/ProductListing";

export const metadata: Metadata = {
  title: "All Products",
  description: "Browse the full Trendora Athletics technical apparel catalogue.",
};

export default function AllProductsPage({
  searchParams,
}: {
  searchParams: ListingSearchParams;
}) {
  return (
    <ProductListing
      title="All Products"
      description="Engineered apparel for everyday utility, streetwear culture, and athletic performance."
      searchParams={searchParams}
    />
  );
}
