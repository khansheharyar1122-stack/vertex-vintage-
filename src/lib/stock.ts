import type { Product, StockStatus } from "@/types";
import { NEW_DROP_DAYS } from "./site";

type StockFields = Pick<Product, "stockStatus" | "reservedUntil">;

/** A lapsed hold counts as available: the next checkout reclaims it. */
export function effectiveStock(p: StockFields, now = Date.now()): StockStatus {
  if (p.stockStatus === "reserved" && p.reservedUntil && Date.parse(p.reservedUntil) <= now)
    return "available";
  return p.stockStatus;
}

export const isAvailable = (p: StockFields) => effectiveStock(p) === "available";

export function isNewDrop(p: Pick<Product, "publishedAt">, now = Date.now()): boolean {
  return Boolean(p.publishedAt && now - Date.parse(p.publishedAt) < NEW_DROP_DAYS * 86_400_000);
}

export const isReduced = (p: Pick<Product, "pricePence" | "wasPence">) => p.wasPence != null && p.wasPence > p.pricePence;
