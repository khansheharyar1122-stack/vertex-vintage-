import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import { CategoryTile } from "@/components/CategoryTile";
import { PageTitle } from "@/components/PageTitle";
import { allCategories, getCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse Vertex Vintage by type, from vintage tees to jackets and denim.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const [categories, products] = await Promise.all([getCategories(), getShopProducts()]);
  const types = allCategories(categories, products);
  return (
    <PageWrap>
      <PageTitle title="Collections">
        What we collect. Each one opens when there’s something in it.
      </PageTitle>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-3">
        {types.map((c) => (
          <li key={c.slug}>
            <CategoryTile {...c} />
          </li>
        ))}
      </ul>
    </PageWrap>
  );
}
