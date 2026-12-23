import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories, stockedCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop all vintage",
  description: "Every piece for sale at Vertex Vintage: tees, sweatshirts, jackets, denim and more. One of each.",
  alternates: { canonical: "/products" },
};

export default async function AllProductsPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  return (
    <ProductListing title="Shop all" products={products} categories={categories} browse={stockedCategories(categories, products)} params={await searchParams} basePath="/products" />
  );
}
