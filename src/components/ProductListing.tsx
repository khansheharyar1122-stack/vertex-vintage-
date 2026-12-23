import { PageWrap } from "@/components/PageWrap";
import { AUDIENCES, CONDITIONS, type Audience, type Category, type Condition, type Product } from "@/types";
import { stockedCategories, type StockedCategory } from "@/lib/categories";
import { parsePounds } from "@/lib/format";
import { breadcrumbJsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { guideBySlug } from "@/content/guides";
import { filterProducts, sizesIn, type SortKey } from "@/lib/products";
import clsx from "clsx";
import Link from "next/link";
import { ButtonLink } from "./Button";
import { EmptyState } from "./EmptyState";
import { JsonLd } from "./JsonLd";
import { TrackList } from "./Track";
import { PageTitle } from "./PageTitle";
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
  browse,
  params,
  basePath,
  about,
}: {
  title: string;
  description?: string;
  products: Product[];
  /** Adds a category filter. */
  categories?: Category[];
  /** Buttons across the top that jump between categories. */
  browse?: StockedCategory[];
  params: ListingParams;
  basePath: string;
  /** Buying help for this type, under the pieces. */
  about?: { about: string[]; guides: string[] };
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
    <PageWrap>
      {shown.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            url: `${SITE_URL}${basePath}`,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: shown.length,
              itemListElement: shown.slice(0, 50).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/products/${p.slug}` })),
            },
          }}
        />
      )}
      {basePath.startsWith("/category/") && <JsonLd data={breadcrumbJsonLd([{ name: "Shop all", path: "/products" }, { name: title, path: basePath }])} />}
      {shown.length > 0 && <TrackList name={title} items={shown.slice(0, 20).map(({ sku, title, pricePence }) => ({ sku, title, pricePence }))} />}
      <PageTitle title={title}>{description}</PageTitle>
      {browse && browse.length > 1 && <Browse categories={browse} here={basePath} />}
      <div className={products.length ? "-mt-6 lg:-mt-8" : undefined}>
        {products.length === 0 ? (
          <EmptyState title="Nothing here right now" art={basePath.replace("/category/", "")} action={<ButtonLink href="#newsletter">Tell me when it changes</ButtonLink>}>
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
                <ProductGrid products={shown} invite />
              </>
            ) : (
              <EmptyState title="No pieces match" action={<ButtonLink href={basePath} variant="secondary">Clear filters</ButtonLink>}>
                Try removing a filter or two.
              </EmptyState>
            )}
          </ProductFilters>
        )}
      </div>
      {about && about.about.length > 0 && <About title={title} text={about.about} guides={about.guides} />}
    </PageWrap>
  );
}

function About({ title, text, guides }: { title: string; text: string[]; guides: string[] }) {
  return (
    <section className="mt-16 grid gap-6 border-t border-on-surface pt-6 lg:mt-24 lg:grid-cols-[1fr_1.6fr] lg:gap-10">
      <h2 className="headline text-[1.75rem] lg:text-4xl">Buying {title.toLowerCase()}</h2>
      <div className="max-w-[68ch] space-y-4 leading-relaxed">
        {text.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <ul>
          {guides.map(guideBySlug).map(
            (g) =>
              g && (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`} className="text-link inline-block py-1.5">
                    {g.title}
                  </Link>
                </li>
              )
          )}
        </ul>
      </div>
    </section>
  );
}

function Browse({ categories, here }: { categories: StockedCategory[]; here: string }) {
  // The open category comes first, so it's never scrolled out of sight.
  const rest = categories.map((c) => ({ href: `/category/${c.slug}`, title: c.title })).sort((a, b) => Number(b.href === here) - Number(a.href === here));
  const links = [{ href: "/products", title: "All" }, ...rest];
  return (
    <nav aria-label="Categories" className={clsx("-mt-2 mb-9 lg:mb-10", here === "/products" && "lg:hidden")}>
      <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none] max-lg:-mx-margin-mobile max-lg:px-margin-mobile">
        {links.map((l) => (
          <li key={l.href} className="flex-shrink-0">
            <Link
              href={l.href}
              aria-current={l.href === here ? "page" : undefined}
              className={clsx(
                "flex min-h-11 items-center whitespace-nowrap rounded-[2px] border px-4 text-sm",
                l.href === here ? "border-ink bg-ink font-semibold text-bone" : "border-outline-variant hover:border-on-surface"
              )}
            >
              {l.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
