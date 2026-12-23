import clsx from "clsx";
import type { Product } from "@/types";
import { formatGBP } from "@/lib/format";
import { isReduced } from "@/lib/stock";

/** The price, with the earlier one crossed out when it has been reduced. */
export function Price({ product: p, className }: { product: Pick<Product, "pricePence" | "wasPence">; className?: string }) {
  return (
    <span className={clsx("whitespace-nowrap tabular-nums", className)}>
      {isReduced(p) && (
        <>
          <span className="sr-only">Was </span>
          <s className="mr-1.5 font-normal opacity-70">{formatGBP(p.wasPence!)}</s>
          <span className="sr-only"> now </span>
        </>
      )}
      {formatGBP(p.pricePence)}
    </span>
  );
}
