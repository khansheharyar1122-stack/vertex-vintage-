import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { formatGBP } from "@/lib/format";
import { effectiveStock, isNewDrop } from "@/lib/stock";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { QuickAdd } from "./QuickAdd";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  const stock = effectiveStock(p);
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-container">
        {p.images[0] ? (
          <Image
            src={p.images[0].url}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-outline">
            <Icon name="image" size={32} />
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
        className="absolute right-1 top-1 z-10 rounded-full text-ink [&>svg]:drop-shadow-[0_0_3px_rgba(255,255,255,0.95)]"
      />
      <div className="flex flex-1 items-start justify-between gap-2 pt-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-snug">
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
    <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 2} />
      ))}
    </div>
  );
}
