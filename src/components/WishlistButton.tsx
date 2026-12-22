"use client";

import clsx from "clsx";
import { useHydrated } from "@/lib/use-hydrated";
import { useWishlistStore } from "@/lib/wishlist-store";
import { Icon } from "./Icon";

export function WishlistButton({ id, title, className }: { id: string; title: string; className?: string }) {
  const saved = useWishlistStore((s) => s.productIds.includes(id));
  const toggle = useWishlistStore((s) => s.toggle);
  const on = useHydrated() && saved;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Save ${title} to wishlist`}
      onClick={() => toggle(id)}
      className={clsx("flex h-11 w-11 items-center justify-center", className)}
    >
      <Icon name="favorite" size={22} filled={on} className={on ? "text-accent" : undefined} />
    </button>
  );
}
