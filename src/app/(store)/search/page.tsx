"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { searchProducts, getNewArrivals } from "@/lib/products";
import type { Product } from "@/types";
import { ProductCard } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    getNewArrivals(4).then(setTrending);
  }, []);

  useEffect(() => {
    if (!initialQuery) {
      setSearched(false);
      return;
    }
    setQuery(initialQuery);
    searchProducts(initialQuery).then((r) => {
      setResults(r);
      setSearched(true);
    });
  }, [initialQuery]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <form onSubmit={submit} className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search technical apparel, garment codes, fabric..."
          className="w-full rounded-sm border border-outline-variant bg-surface-container py-4 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
        />
      </form>

      {!searched && (
        <div className="mt-10">
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-accent">
            Trending Technical Gear
          </p>
          <h2 className="mt-1 font-display text-xl font-bold uppercase text-on-surface">
            Frequently searched this week
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {trending.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}

      {searched && results.length > 0 && (
        <div className="mt-10">
          <p className="mb-6 text-xs text-on-surface-variant">
            Showing {results.length} results for &ldquo;{initialQuery}&rdquo;
          </p>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}

      {searched && results.length === 0 && (
        <div className="mt-10">
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            No Direct Matches
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-on-surface">
            &ldquo;{initialQuery}&rdquo; not found in catalogue
          </h2>
          <p className="mt-2 max-w-md text-sm text-on-surface-variant">
            We couldn&apos;t find an exact match. Here are a few things you might be looking for
            instead.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {trending.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            <Link
              href="/products"
              className="rounded-sm border border-outline-variant px-4 py-2 text-xs font-display font-semibold uppercase tracking-wide text-on-surface hover:border-accent hover:text-accent"
            >
              View All Products
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchContent />
    </Suspense>
  );
}
