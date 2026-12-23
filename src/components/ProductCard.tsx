import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Product } from "@/types";
import { effectiveStock, isNewDrop, isReduced } from "@/lib/stock";
import { Badge } from "./Badge";
import { GarmentFlat } from "./GarmentFlat";
import { Hanger } from "./Hanger";
import { Icon } from "./Icon";
import { Price } from "./Price";
import { QuickAdd } from "./QuickAdd";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product: p, priority, lead }: { product: Product; priority?: boolean; /** Twice the size, to open a grid. */ lead?: boolean }) {
  const stock = effectiveStock(p);
  return (
    <article className={clsx("group relative flex flex-col", lead && "col-span-2 lg:row-span-2")}>
      <div className={clsx("relative aspect-[4/5] overflow-hidden bg-surface-container text-on-surface", lead && "lg:aspect-auto lg:flex-1")}>
        {p.images[0] ? (
          <>
          <Image
            src={p.images[0].url}
            alt=""
            fill
            priority={priority}
            sizes={lead ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {/* Hidden, so never downloaded, on phones and touch screens. */}
          {p.images[1] && (
            <Image src={p.images[1].url} alt="" fill sizes={lead ? "50vw" : "25vw"} className="hidden object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:block" />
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
          ) : isReduced(p) ? (
            <Badge tone="accent">Reduced</Badge>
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
      <div className={clsx("flex items-start justify-between gap-2 pt-3", !lead && "flex-1")}>
        <div className="min-w-0">
          <h3 className={clsx("line-clamp-2 font-medium leading-snug", lead ? "text-base lg:text-lg" : "text-[15px]")}>
            {/* Stretches over the card so the photo is part of the same link. */}
            <Link href={`/products/${p.slug}`} className="after:absolute after:inset-0">
              {p.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm opacity-80">
            {p.sizeLabel}, {p.condition}
          </p>
          <p className={clsx("mt-1 font-semibold", lead ? "text-base" : "text-[15px]")}>
            <Price product={p} />
          </p>
        </div>
        {stock === "available" && <QuickAdd product={p} />}
      </div>
    </article>
  );
}

/** Fills the row beside one or two pieces: a bare hanger, waiting for the next. */
function Invite({ beside }: { beside: number }) {
  return (
    <a
      href="#newsletter"
      className={clsx(
        "group relative flex-col justify-between overflow-hidden border border-ink-line bg-ink p-4 text-bone sm:p-6",
        // On a phone two pieces already fill the row.
        beside === 1 ? "flex sm:col-span-2" : "hidden sm:flex"
      )}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-10 h-1 bg-bone sm:top-14" />
      <span className="mx-auto mt-[22px] block w-full max-w-60 sm:mt-7">
        <Hanger />
      </span>
      <span>
        <span className="headline block text-xl sm:text-2xl">Be first to the next one</span>
        <span className="mt-2 flex items-center gap-2 text-sm font-semibold group-hover:underline sm:text-base">
          Get the email <Icon name="arrow_forward" size={18} />
        </span>
      </span>
    </a>
  );
}

export function ProductGrid({ products, invite }: { products: Product[]; /** Offer the newsletter where a short row would leave a gap. */ invite?: boolean }) {
  return (
    // Three or fewer get wider columns, so a small drop still fills the row.
    <div className={clsx("grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:gap-y-12", products.length > 3 && "lg:grid-cols-4")}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 2} />
      ))}
      {invite && products.length > 0 && products.length < 3 && <Invite beside={products.length} />}
    </div>
  );
}
