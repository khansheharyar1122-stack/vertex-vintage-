import { unstable_cache } from "next/cache";
import { getCategories, stockedCategories } from "./categories";
import { getShopProducts } from "./products";

const read = unstable_cache(
  async () => {
    const [categories, products] = await Promise.all([getCategories(), getShopProducts()]);
    return stockedCategories(categories, products).map(({ slug, title }) => ({ slug, title }));
  },
  ["menu-categories"],
  { revalidate: 60 }
);

/** Categories with stock, for the phone menu. Up to a minute old; a failed read only shortens the menu. */
export const menuCategories = () => read().catch(() => []);
