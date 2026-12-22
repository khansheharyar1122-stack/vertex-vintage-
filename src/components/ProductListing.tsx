import { getFilteredProducts, type ProductFilters as Filters } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { ProductFilters } from "@/components/ProductFilters";
import { ProductSort } from "@/components/ProductSort";

export interface ListingSearchParams {
  sort?: string;
  sizes?: string;
  colors?: string;
  sale?: string;
  inStock?: string;
  minPrice?: string;
  maxPrice?: string;
}

export async function ProductListing({
  title,
  description,
  category,
  searchParams,
}: {
  title: string;
  description?: string;
  category?: string;
  searchParams: ListingSearchParams;
}) {
  const filters: Filters = {
    category,
    sort: (searchParams.sort as Filters["sort"]) ?? "featured",
    sizes: searchParams.sizes?.split(",").filter(Boolean),
    colors: searchParams.colors?.split(",").filter(Boolean),
    onSaleOnly: searchParams.sale === "1",
    inStockOnly: searchParams.inStock === "1",
    minPrice: searchParams.minPrice ? Number(searchParams.minPrice) : undefined,
    maxPrice: searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined,
  };

  const products = await getFilteredProducts(filters);

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
        {products.length} Catalogued Pieces
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold uppercase text-on-surface sm:text-4xl">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-lg text-sm text-on-surface-variant">{description}</p>
      )}

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <ProductFilters />

        <div className="flex-1">
          <div className="mb-6 flex items-center justify-end">
            <ProductSort />
          </div>

          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-md border border-outline-variant py-20 text-center">
              <p className="font-display text-sm font-semibold uppercase text-on-surface">
                No garments matched these filters
              </p>
              <p className="text-xs text-on-surface-variant">
                Try clearing a filter or browsing a different category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
