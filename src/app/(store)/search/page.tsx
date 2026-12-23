import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageTitle } from "@/components/PageTitle";
import { ProductGrid } from "@/components/ProductCard";
import { TrackSearch } from "@/components/Track";
import { getShopProducts, matchesSearch } from "@/lib/products";

// Stock is one of one, so what is for sale is read fresh every time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const all = await getShopProducts();
  const results = q ? all.filter((p) => matchesSearch(p, q)) : [];

  return (
    <PageWrap>
      {q && <TrackSearch term={q} results={results.length} />}
      <PageTitle title="Search" />
      <form action="/search" role="search" className="flex max-w-2xl gap-2">
        <input name="q" type="search" defaultValue={q} key={q} aria-label="Search the shop" placeholder="Brand, item, colour or size" className="field" />
        <Button type="submit">Search</Button>
      </form>
      <div className="mt-10">
        {results.length > 0 ? (
          <>
            <p className="mb-6 text-on-surface-variant">
              {results.length} {results.length === 1 ? "piece" : "pieces"} for “{q}”
            </p>
            <h2 className="sr-only">Pieces</h2>
            <ProductGrid products={results} invite />
          </>
        ) : q ? (
          <EmptyState title={`Nothing found for “${q}”`} action={<ButtonLink href="/products" variant="secondary">Shop all</ButtonLink>}>
            Try fewer words, or search by brand or type of garment.
          </EmptyState>
        ) : all.length > 0 ? (
          <>
            <h2 className="mb-6 font-display text-xl font-semibold">Latest pieces</h2>
            <ProductGrid products={all.slice(0, 4)} />
          </>
        ) : (
          <EmptyState title="Nothing to search yet" art="vintage-tees" action={<ButtonLink href="#newsletter">Tell me when it changes</ButtonLink>}>
            The first pieces are on their way.
          </EmptyState>
        )}
      </div>
    </PageWrap>
  );
}
