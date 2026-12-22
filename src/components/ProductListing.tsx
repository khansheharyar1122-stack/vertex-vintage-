import { AUDIENCES, CONDITIONS, type Audience, type Category, type Condition, type Product } from "@/types";
import { stockedCategories } from "@/lib/categories";
import { parsePounds } from "@/lib/format";
import { filterProducts, sizesIn, type SortKey } from "@/lib/products";
import { ButtonLink } from "./Button";
import { EmptyState } from "./EmptyState";
import { ProductGrid } from "./ProductCard";
import { ProductFilters } from "./ProductFilters";

export type ListingParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const many = (v: string | string[] | undefined) => one(v).split(",").filter(Boolean);

export function ProductListing({
  title,
  description,
  products,
  categories,
  params,
  basePath,
}: {
  title: string;
  description?: string;
  products: Product[];
  categories?: Category[];
  params: ListingParams;
  basePath: string;
}) {
  const category = one(params.category);
  const shown = filterProducts(
    categories && category ? products.filter((p) => p.category === category) : products,
    {
      audience: AUDIENCES.find((a): a is Audience => a === one(params.for)),
      sizes: many(params.size),
      conditions: many(params.condition).filter((c): c is Condition => CONDITIONS.includes(c as Condition)),
      minPence: parsePounds(one(params.min)) ?? undefined,
      maxPence: parsePounds(one(params.max)) ?? undefined,
      availableOnly: one(params.available) === "1",
      sort: one(params.sort) as SortKey,
    }
  );

  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="headline text-4xl sm:text-5xl lg:text-6xl">{title}</h1>
      {description && <p className="mt-4 max-w-xl text-lg text-on-surface-variant">{description}</p>}
      <div className="mt-8">
        {products.length === 0 ? (
          <EmptyState title="Nothing here right now" action={<ButtonLink href="/">Back to the homepage</ButtonLink>}>
            New pieces are added as they’re found. Sign up below and we’ll email you when they land.
          </EmptyState>
        ) : (
          <ProductFilters
            sizes={sizesIn(products)}
            categories={categories && stockedCategories(categories, products)}
            count={shown.length}
          >
            {shown.length ? (
              <>
                <h2 className="sr-only">Pieces</h2>
                <ProductGrid products={shown} />
              </>
            ) : (
              <EmptyState title="No pieces match" action={<ButtonLink href={basePath} variant="secondary">Clear filters</ButtonLink>}>
                Try removing a filter or two.
              </EmptyState>
            )}
          </ProductFilters>
        )}
      </div>
    </div>
  );
}
