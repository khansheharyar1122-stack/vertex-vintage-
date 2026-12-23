import type { PricePoint, Product } from "@/types";

/*
 * A crossed-out price has to be one the piece was really on sale at. So the
 * server keeps every price a piece is published at, and "was" can only ever
 * come from that list. Nobody types it in.
 */

type Before = Pick<Product, "prices" | "pricePence" | "publication" | "publishedAt" | "createdAt"> | null;

/** The price list after a save. Drafts add nothing: nobody could buy at that price. */
export function recordPrice(before: Before, next: Pick<Product, "pricePence" | "publication">, now: string): PricePoint[] {
  const list = before?.prices.length
    ? before.prices
    : before?.publication === "published"
      ? [{ pence: before.pricePence, from: before.publishedAt ?? before.createdAt }]
      : [];
  return next.publication !== "published" || list.at(-1)?.pence === next.pricePence
    ? list
    : [...list, { pence: next.pricePence, from: now }].slice(-50);
}

/** The most recent higher price, and the days it ran between. */
export function earlierPrice(prices: PricePoint[], pence: number): { pence: number; from: string; to: string | null } | null {
  const i = prices.findLastIndex((p) => p.pence > pence);
  return i < 0 ? null : { ...prices[i], to: prices[i + 1]?.from ?? null };
}
