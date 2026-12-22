"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, Product } from "@/types";
import { MAX_BAG_ITEMS } from "./site";

interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  open: () => void;
  close: () => void;
  addLine: (line: CartLine) => void;
  removeLines: (productIds: string[]) => void;
  /** Refreshes prices and titles from the live catalogue. */
  sync: (products: Product[]) => void;
}

export function toCartLine(p: Product): CartLine {
  return {
    productId: p.id,
    slug: p.slug,
    sku: p.sku,
    title: p.title,
    image: p.images[0]?.url ?? "",
    sizeLabel: p.sizeLabel,
    condition: p.condition,
    pricePence: p.pricePence,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      isOpen: false,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      addLine: (line) =>
        set((s) => ({
          isOpen: true,
          lines:
            s.lines.length >= MAX_BAG_ITEMS || s.lines.some((l) => l.productId === line.productId)
              ? s.lines
              : [...s.lines, line],
        })),
      removeLines: (ids) =>
        set((s) => ({ lines: s.lines.filter((l) => !ids.includes(l.productId)) })),
      sync: (products) =>
        set((s) => ({
          lines: s.lines.map((l) => {
            const live = products.find((p) => p.id === l.productId);
            return live ? toCartLine(live) : l;
          }),
        })),
    }),
    { name: "vertex-bag", partialize: (s) => ({ lines: s.lines }) }
  )
);

export const bagTotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.pricePence, 0);
