"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { WishlistButton } from "@/components/WishlistButton";
import { track } from "@/lib/analytics";
import { toCartLine, useCartStore } from "@/lib/cart-store";
import { formatGBP } from "@/lib/format";
import { effectiveStock } from "@/lib/stock";
import { useHydrated } from "@/lib/use-hydrated";
import type { Product } from "@/types";

export function BuyBox({ product, more }: { product: Product; /** Where to find similar pieces once this one has gone. */ more?: { href: string; title: string } | null }) {
  const { addLine, open } = useCartStore();
  const inBag = useCartStore((s) => s.lines.some((l) => l.productId === product.id));
  const has = useHydrated() && inBag;
  const stock = effectiveStock(product);

  useEffect(() => track("view_item", [product]), [product]);

  // On a phone, the button follows once it has scrolled off the top.
  const box = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    // Everything below the screen counts as in view, so only scrolling past is "out",
    // even when a jump skips over the button.
    const seen = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting), { rootMargin: "0px 0px 100000px 0px" });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  function buy() {
    if (has) return open();
    const line = toCartLine(product);
    addLine(line);
    track("add_to_cart", [line]);
  }

  if (stock !== "available" && stock !== "reserved")
    return (
      <div className="border-l-4 border-ink bg-surface-container-low p-4">
        <p className="font-display text-lg font-semibold">Sold</p>
        <p className="mt-1 text-on-surface-variant">There was only one of these.</p>
        <ButtonLink href={more?.href ?? "/products"} className="mt-4">
          {more ? `More ${more.title.toLowerCase()}` : "See what’s still here"}
        </ButtonLink>
      </div>
    );

  return (
    <div>
      <div ref={box} className="flex gap-2">
        <Button
          size="lg"
          fullWidth
          disabled={stock === "reserved" && !has}
          onClick={buy}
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
      {passed && (stock === "available" || has) && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-on-surface bg-background px-margin-mobile py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{product.title}</p>
            <p className="text-sm text-on-surface-variant">
              {formatGBP(product.pricePence)}, size {product.sizeLabel}
            </p>
          </div>
          <Button onClick={buy}>{has ? "View bag" : "Add to bag"}</Button>
        </div>
      )}
    </div>
  );
}
