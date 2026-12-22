"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/types";
import { formatPKR } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { Button } from "@/components/Button";
import { Badge } from "@/components/Badge";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import { productInquiryLink } from "@/lib/whatsapp";
import { TrustBar } from "@/components/TrustBar";


export function ProductDetailClient({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const [activeImage, setActiveImage] = useState(0);
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const addLine = useCartStore((s) => s.addLine);
  const openCart = useCartStore((s) => s.open);
  const wishlisted = useWishlistStore((s) => s.has(product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  const sizesForColor = useMemo(
    () => product.variants.filter((v) => v.color === color),
    [product.variants, color]
  );

  const selectedVariant = useMemo(
    () => sizesForColor.find((v) => v.size === size) ?? null,
    [sizesForColor, size]
  );

  const price = product.salePrice ?? product.price;

  function stockLabel(stock: number) {
    if (stock === 0) return { text: "Out of Stock", tone: "error" as const };
    if (stock <= 5) return { text: `Low Stock — ${stock} left`, tone: "accent" as const };
    return { text: "In Stock", tone: "outline" as const };
  }

  function handleAddToBag() {
    if (!selectedVariant || selectedVariant.stock < 1) return;
    addLine({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      color,
      size: selectedVariant.size,
      unitPrice: price,
      quantity,
      sku: selectedVariant.sku,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
    openCart();
  }

  const whatsappHref = productInquiryLink({
    productName: product.name,
    sku: product.sku,
    color,
    size,
    quantity,
  });

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-8 lg:px-margin">
      <nav className="mb-6 flex items-center gap-1 text-[11px] text-on-surface-variant">
        <Link href="/">Home</Link> /<Link href={`/category/${product.category}`}> {product.subcategory}</Link>{" "}
        / <span className="text-on-surface">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-surface-container-high">
            <Image
              src={product.images[activeImage] ?? product.images[0]}
              alt={product.name}
              fill
              priority
              className="object-cover"
            />
            <div className="absolute left-3 top-3 flex flex-col gap-1">
              {product.bestSeller && <Badge tone="outline">Best Seller</Badge>}
              {product.discountPercent && <Badge tone="accent">Save {product.discountPercent}%</Badge>}
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  onClick={() => setActiveImage(i)}
                  className={`relative h-16 w-14 overflow-hidden rounded-sm border ${
                    i === activeImage ? "border-accent" : "border-outline-variant"
                  }`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
            Trendora Athletics Technicwear &middot; SKU: {product.sku}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase leading-tight text-on-surface sm:text-3xl">
            {product.name}
          </h1>
          <div className="mt-2 flex items-center gap-2 text-xs text-on-surface-variant">
            <span className="flex items-center gap-1 text-accent">
              <Icon name="star" size={14} /> {product.rating}
            </span>
            ({product.reviewCount} reviews)
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-2xl font-bold text-on-surface">
              {formatPKR(price)}
            </span>
            {product.salePrice && (
              <span className="text-sm text-on-surface-variant line-through">
                {formatPKR(product.price)}
              </span>
            )}
            <span className="text-xs text-on-surface-variant">Tax included &middot; Cash on Delivery available</span>
          </div>

          {/* Color */}
          <div className="mt-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-on-surface">
              Color: <span className="font-normal text-on-surface-variant">{color}</span>
            </p>
            <div className="flex gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setColor(c.name);
                    setSize(null);
                  }}
                  title={c.name}
                  className={`h-9 w-9 rounded-full border-2 ${
                    color === c.name ? "border-accent" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Size */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-on-surface">
                Select Size
              </p>
              <button className="text-[11px] font-medium text-accent underline">
                Size Advisory Chart
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizesForColor.map((v) => (
                <button
                  key={v.size}
                  disabled={v.stock === 0}
                  onClick={() => setSize(v.size)}
                  className={`rounded-sm border px-4 py-2 text-xs font-semibold ${
                    size === v.size
                      ? "border-accent bg-accent text-on-accent"
                      : v.stock === 0
                      ? "cursor-not-allowed border-outline-variant text-on-surface-variant/40 line-through"
                      : "border-outline-variant text-on-surface hover:border-on-surface"
                  }`}
                >
                  {v.size}
                </button>
              ))}
            </div>
            {selectedVariant && (
              <p
                className={`mt-2 text-xs font-medium ${
                  stockLabel(selectedVariant.stock).tone === "error"
                    ? "text-error"
                    : stockLabel(selectedVariant.stock).tone === "accent"
                    ? "text-accent"
                    : "text-on-surface-variant"
                }`}
              >
                {stockLabel(selectedVariant.stock).text}
              </p>
            )}
          </div>

          {/* Quantity + Add to bag */}
          <div className="mt-6 flex gap-3">
            <div className="flex items-center gap-3 rounded-sm border border-outline-variant px-3">
              <button
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="py-2 text-on-surface"
              >
                −
              </button>
              <span className="w-4 text-center text-sm">{quantity}</span>
              <button
                aria-label="Increase quantity"
                onClick={() =>
                  setQuantity((q) =>
                    selectedVariant ? Math.min(selectedVariant.stock, q + 1) : q + 1
                  )
                }
                className="py-2 text-on-surface"
              >
                +
              </button>
            </div>
            <Button
              fullWidth
              size="lg"
              disabled={!selectedVariant || selectedVariant.stock < 1}
              onClick={handleAddToBag}
            >
              {justAdded
                ? "Added ✓"
                : !size
                ? "Select a Size"
                : `Add to Bag — ${formatPKR(price * quantity)}`}
            </Button>
            <button
              aria-label="Add to wishlist"
              onClick={() => toggleWishlist(product.id)}
              className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-sm border border-outline-variant"
            >
              <Icon
                name="favorite"
                className={wishlisted ? "text-accent" : "text-on-surface"}
                style={wishlisted ? { fontVariationSettings: '"FILL" 1' } : undefined}
              />
            </button>
          </div>

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-2 rounded-sm border border-outline-variant py-3 text-xs font-display font-semibold uppercase tracking-wide text-on-surface hover:border-accent hover:text-accent"
            >
              <Icon name="chat" size={16} /> Fast Order via WhatsApp Support
            </a>
          )}

          {/* Specs */}
          <div className="mt-8 border-t border-outline-variant pt-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-on-surface">
              Technical Specifications
            </p>
            <p className="text-sm leading-relaxed text-on-surface-variant">{product.description}</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-16 border-t border-outline-variant pt-10">
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-accent">
            Match the Performance
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-on-surface">
            Complete the Kit
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-16">
        <TrustBar />
      </div>
    </div>
  );
}
