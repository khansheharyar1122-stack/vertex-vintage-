"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWishlistStore } from "@/lib/wishlist-store";
import { getAllProducts } from "@/lib/products";
import type { Product } from "@/types";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function WishlistPage() {
  const productIds = useWishlistStore((s) => s.productIds);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getAllProducts().then((products) => {
      setAllProducts(products);
      setLoaded(true);
    });
  }, []);

  const saved = allProducts.filter((p) => productIds.includes(p.id));

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
        {saved.length} Items Stored
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold uppercase text-on-surface sm:text-4xl">
        Saved Vault
      </h1>

      {loaded && saved.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-md border border-outline-variant py-20 text-center">
          <Icon name="favorite" size={36} className="text-on-surface-variant" />
          <p className="text-sm text-on-surface-variant">
            Nothing saved yet &mdash; tap the heart on any product to add it here.
          </p>
          <Link href="/products">
            <Button variant="secondary">Browse Products</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {saved.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
