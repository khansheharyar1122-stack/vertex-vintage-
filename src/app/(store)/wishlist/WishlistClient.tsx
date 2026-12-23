"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { ProductGrid } from "@/components/ProductCard";
import { getProductsByIds } from "@/lib/products";
import { useWishlistStore } from "@/lib/wishlist-store";
import type { Product } from "@/types";

export function WishlistClient() {
  const ids = useWishlistStore((s) => s.productIds);
  const [loaded, setLoaded] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setFailed(false);
    getProductsByIds(useWishlistStore.getState().productIds).then(setLoaded, () => setFailed(true));
  }, [attempt]);

  if (failed)
    return (
      <Notice tone="error">
        We couldn’t load your wishlist.{" "}
        <Button size="sm" variant="secondary" className="ml-2" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </Notice>
    );
  if (!loaded) return <p role="status">Loading your saved pieces…</p>;

  const saved = loaded.filter((p) => ids.includes(p.id));
  if (!saved.length)
    return (
      <EmptyState title="Nothing saved yet" art="unique-finds" action={<ButtonLink href="/products">Shop all</ButtonLink>}>
        Tap the heart on a piece to keep it here. Saving doesn’t hold it, so someone else can still buy it.
      </EmptyState>
    );
  return <ProductGrid products={saved} />;
}
