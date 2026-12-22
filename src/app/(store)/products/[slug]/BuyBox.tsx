"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { WishlistButton } from "@/components/WishlistButton";
import { track } from "@/lib/analytics";
import { toCartLine, useCartStore } from "@/lib/cart-store";
import { effectiveStock } from "@/lib/stock";
import { useHydrated } from "@/lib/use-hydrated";
import type { Product } from "@/types";

export function BuyBox({ product }: { product: Product }) {
  const { addLine, open } = useCartStore();
  const inBag = useCartStore((s) => s.lines.some((l) => l.productId === product.id));
  const has = useHydrated() && inBag;
  const stock = effectiveStock(product);

  useEffect(() => track("view_item", [product]), [product]);

  if (stock !== "available" && stock !== "reserved")
    return (
      <div className="border-l-4 border-ink bg-surface-container-low p-4">
        <p className="font-display text-lg font-bold">Sold</p>
        <p className="mt-1 text-on-surface-variant">There was only one of these.</p>
        <ButtonLink href="/products" className="mt-4">
          See what’s still here
        </ButtonLink>
      </div>
    );

  return (
    <div>
      <div className="flex gap-2">
        <Button
          size="lg"
          fullWidth
          disabled={stock === "reserved" && !has}
          onClick={() => {
            if (has) return open();
            const line = toCartLine(product);
            addLine(line);
            track("add_to_cart", [line]);
          }}
        >
          {has ? "In your bag. View bag" : stock === "reserved" ? "On hold" : "Add to bag"}
        </Button>
        <WishlistButton id={product.id} title={product.title} className="!h-12 !w-12 flex-shrink-0 rounded-[2px] border border-on-surface/70" />
      </div>
      <p className="mt-3 text-sm text-on-surface-variant">
        {stock === "reserved"
          ? "Someone is paying for this right now. If they don’t finish within the hour, it goes back on sale."
          : "One available. Adding it to your bag doesn’t hold it."}
      </p>
    </div>
  );
}
