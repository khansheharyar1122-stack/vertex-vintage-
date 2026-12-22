"use client";

import type { Product } from "@/types";
import { track } from "@/lib/analytics";
import { toCartLine, useCartStore } from "@/lib/cart-store";
import { useHydrated } from "@/lib/use-hydrated";
import { Icon } from "./Icon";

export function QuickAdd({ product }: { product: Product }) {
  const addLine = useCartStore((s) => s.addLine);
  const open = useCartStore((s) => s.open);
  const inBag = useCartStore((s) => s.lines.some((l) => l.productId === product.id));
  const on = useHydrated() && inBag;
  return (
    <button
      type="button"
      aria-label={on ? `${product.title} is in your bag. Open bag` : `Add ${product.title} to bag`}
      onClick={() => {
        if (on) return open();
        const line = toCartLine(product);
        addLine(line);
        track("add_to_cart", [line]);
      }}
      className="relative z-10 -mr-1 -mt-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ink hover:text-bone"
    >
      <Icon name={on ? "check" : "add"} size={22} />
    </button>
  );
}
