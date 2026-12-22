import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { CategoryTile } from "@/components/CategoryTile";
import { EmptyState } from "@/components/EmptyState";
import { getCategories, stockedCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse Vertex Vintage by type, from vintage tees to jackets and denim.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const [categories, products] = await Promise.all([getCategories(), getShopProducts()]);
  const stocked = stockedCategories(categories, products);
  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="headline mb-10 text-4xl sm:text-5xl lg:text-6xl">Collections</h1>
      {stocked.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-3">
          {stocked.map((c) => (
            <li key={c.slug}>
              <CategoryTile {...c} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing on the rail yet" action={<ButtonLink href="/about">About us</ButtonLink>}>
          Collections open up as pieces are added to them.
        </EmptyState>
      )}
    </div>
  );
}
