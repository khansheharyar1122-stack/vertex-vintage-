"use client";

import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/types";
import { formatPKR } from "@/lib/format";
import { totalStock } from "@/lib/products";
import { useWishlistStore } from "@/lib/wishlist-store";
import { useCartStore } from "@/lib/cart-store";
import { Badge } from "./Badge";
import { Icon } from "./Icon";

export function ProductCard({ product }: { product: Product }) {
  const stock = totalStock(product);
  const outOfStock = stock === 0;
  const lowStock = stock > 0 && stock <= 5;
  const wishlisted = useWishlistStore((s) => s.has(product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const addLine = useCartStore((s) => s.addLine);

  const firstAvailable = product.variants.find((v) => v.stock > 0);

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (!firstAvailable) return;
    addLine({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      color: firstAvailable.color,
      size: firstAvailable.size,
      unitPrice: product.salePrice ?? product.price,
      quantity: 1,
      sku: firstAvailable.sku,
    });
  }

  return (
    <div className="group relative flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[3/4] overflow-hidden rounded-md bg-surface-container-high"
      >
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
            <Icon name="image" />
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {product.discountPercent ? (
            <Badge tone="accent">-{product.discountPercent}% Sale</Badge>
          ) : null}
          {product.newArrival ? <Badge tone="neutral">New Drop</Badge> : null}
          {product.bestSeller ? <Badge tone="outline">Best Seller</Badge> : null}
        </div>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Badge tone="error">Out of Stock</Badge>
          </div>
        )}

        <button
          type="button"
          aria-label="Add to wishlist"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/60 text-on-surface backdrop-blur-sm transition-colors hover:bg-background/90"
        >
          <Icon
            name="favorite"
            size={18}
            className={wishlisted ? "text-accent" : undefined}
            style={wishlisted ? { fontVariationSettings: '"FILL" 1' } : undefined}
          />
        </button>
      </Link>

      <div className="mt-3 flex flex-col gap-1">
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-display text-sm font-semibold leading-snug text-on-surface">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-display font-semibold text-on-surface">
            {formatPKR(product.salePrice ?? product.price)}
          </span>
          {product.salePrice ? (
            <span className="text-on-surface-variant line-through">
              {formatPKR(product.price)}
            </span>
          ) : null}
        </div>
        {lowStock && !outOfStock ? (
          <span className="text-[11px] font-medium uppercase tracking-wide text-accent">
            Low stock &mdash; {stock} left
          </span>
        ) : null}
        {!outOfStock && (
          <button
            type="button"
            onClick={quickAdd}
            className="mt-2 rounded-sm border border-outline-variant py-2 text-[11px] font-display font-semibold uppercase tracking-wide text-on-surface transition-colors hover:border-accent hover:text-accent"
          >
            Add to Cart
          </button>
        )}
      </div>
    </div>
  );
}
