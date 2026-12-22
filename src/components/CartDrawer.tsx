"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/lib/cart-store";
import { formatPKR } from "@/lib/format";
import { Icon } from "./Icon";
import { Button } from "./Button";

export function CartDrawer() {
  const { isOpen, close, lines, setQuantity, removeLine, subtotal } = useCartStore((s) => ({
    isOpen: s.isOpen,
    close: s.close,
    lines: s.lines,
    setQuantity: s.setQuantity,
    removeLine: s.removeLine,
    subtotal: s.subtotal(),
  }));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Close cart"
        onClick={close}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
      />
      <div className="relative flex h-full w-full max-w-md flex-col bg-surface-container-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-on-surface">
            Your Cart &middot; {lines.length} {lines.length === 1 ? "item" : "items"}
          </h2>
          <button onClick={close} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <Icon name="shopping_bag" size={36} className="text-on-surface-variant" />
              <p className="text-sm text-on-surface-variant">Your cart is empty.</p>
              <Link href="/products" onClick={close}>
                <Button variant="secondary" size="sm">
                  Browse Products
                </Button>
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {lines.map((line) => (
                <li key={line.sku} className="flex gap-3 border-b border-outline-variant pb-4">
                  <div className="relative h-20 w-16 flex-shrink-0 overflow-hidden rounded-sm bg-surface-container-high">
                    {line.image ? (
                      <Image src={line.image} alt={line.name} fill className="object-cover" />
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
                        {line.name}
                      </p>
                      <button
                        aria-label="Remove item"
                        onClick={() => removeLine(line.sku)}
                        className="text-on-surface-variant hover:text-error"
                      >
                        <Icon name="delete" size={16} />
                      </button>
                    </div>
                    <p className="text-[11px] text-on-surface-variant">
                      {line.color} / {line.size}
                    </p>
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-sm border border-outline-variant px-2 py-1">
                        <button
                          aria-label="Decrease quantity"
                          onClick={() => setQuantity(line.sku, line.quantity - 1)}
                          className="text-on-surface"
                        >
                          −
                        </button>
                        <span className="w-4 text-center text-xs">{line.quantity}</span>
                        <button
                          aria-label="Increase quantity"
                          onClick={() => setQuantity(line.sku, line.quantity + 1)}
                          className="text-on-surface"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-display text-sm font-semibold text-on-surface">
                        {formatPKR(line.unitPrice * line.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-outline-variant px-6 py-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-sm font-semibold uppercase tracking-wide text-on-surface">
                Subtotal
              </span>
              <span className="font-display text-lg font-bold text-accent">
                {formatPKR(subtotal)}
              </span>
            </div>
            <Link href="/checkout" onClick={close}>
              <Button fullWidth size="lg">
                Proceed to Secure Checkout &rarr;
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
