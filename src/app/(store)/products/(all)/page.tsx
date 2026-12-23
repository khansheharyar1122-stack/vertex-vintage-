import type { Metadata } from "next";
import { ProductListing, type ListingParams } from "@/components/ProductListing";
import { getCategories, stockedCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Vintage Clothing Online UK",
  description: "Shop vintage tees, sweatshirts, jackets, denim and sportswear. One of each, measured in cm and inches, condition graded, UK delivery.",
  alternates: { canonical: "/products" },
};

export default async function AllProductsPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  return (
    <ProductListing title="Shop all" products={products} categories={categories} browse={stockedCategories(categories, products)} params={await searchParams} basePath="/products" />
  );
}
