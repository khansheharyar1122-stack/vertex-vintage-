import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Product } from "@/types";
import { formatGBP } from "@/lib/format";
import { effectiveStock, isNewDrop } from "@/lib/stock";
import { Badge } from "./Badge";
import { GarmentFlat } from "./GarmentFlat";
import { QuickAdd } from "./QuickAdd";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  const stock = effectiveStock(p);
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-container">
        {p.images[0] ? (
          <>
          <Image
            src={p.images[0].url}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {/* Hidden, so never downloaded, on phones and touch screens. */}
          {p.images[1] && (
            <Image src={p.images[1].url} alt="" fill sizes="25vw" className="hidden object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:block" />
          )}
          </>
        ) : (
          <span className="flat flex h-full items-center justify-center p-[14%]">
            <GarmentFlat category={p.category} className="h-full w-full" />
          </span>
        )}
        <div className="absolute left-2 top-2">
          {stock === "reserved" ? (
            <Badge tone="paper">On hold</Badge>
          ) : stock !== "available" ? (
            <Badge tone="ink">Sold</Badge>
          ) : isNewDrop(p) ? (
            <Badge tone="paper">New</Badge>
          ) : null}
        </div>
      </div>
      <WishlistButton
        id={p.id}
        title={p.title}
        className="absolute right-1 top-1 z-10 text-ink before:absolute before:inset-1 before:-z-10 before:rounded-full before:bg-bone/90"
      />
      <div className="flex flex-1 items-start justify-between gap-2 pt-3">
        <div className="min-w-0">
          <h3 className="line-clamp-3 text-[15px] font-semibold leading-snug">
            {/* Stretches over the card so the photo is part of the same link. */}
            <Link href={`/products/${p.slug}`} className="after:absolute after:inset-0">
              {p.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            {p.sizeLabel}, {p.condition}
          </p>
          <p className="mt-1 text-[15px] font-semibold">{formatGBP(p.pricePence)}</p>
        </div>
        {stock === "available" && <QuickAdd product={p} />}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    // Three or fewer get wider columns, so a small drop still fills the row.
    <div className={clsx("grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:gap-y-12", products.length > 3 && "lg:grid-cols-4")}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 2} />
      ))}
    </div>
  );
}
