"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { useCartStore } from "@/lib/cart-store";
import type { CartLine } from "@/types";

/** Refreshes while payment is being confirmed, then empties those pieces from
 * the bag and records the sale once. */
export function OrderEffects({
  pending,
  inReview,
  placed,
  orderNumber,
  totalPence,
  items,
}: {
  pending: boolean;
  inReview: boolean;
  placed: boolean;
  orderNumber: string;
  totalPence: number;
  items: CartLine[];
}) {
  const router = useRouter();
  const removeLines = useCartStore((s) => s.removeLines);

  useEffect(() => {
    if (!pending) return;
    let tries = 0;
    const timer = setInterval(() => {
      if (++tries > 20) clearInterval(timer);
      else router.refresh();
    }, 3000);
    return () => clearInterval(timer);
  }, [pending, router]);

  useEffect(() => {
    if (placed || inReview) removeLines(items.map((i) => i.productId));
    if (!placed) return;
    const key = `vertex-tracked-${orderNumber}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    track("purchase", items, { totalPence, orderNumber });
  }, [placed, inReview, items, orderNumber, totalPence, removeLines]);

  return null;
}
