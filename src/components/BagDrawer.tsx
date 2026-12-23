"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { bagTotal, useCartStore } from "@/lib/cart-store";
import { formatGBP } from "@/lib/format";
import { getProductsByIds } from "@/lib/products";
import { isAvailable } from "@/lib/stock";
import { Button, ButtonLink } from "./Button";
import { Icon } from "./Icon";

/** Checks the bag against live stock whenever `active`. Returns the ids that
 * can't be bought right now, and refreshes prices on the rest. */
export function useBagCheck(active: boolean) {
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const ids = useCartStore((s) => s.lines.map((l) => l.productId).join(","));
  const sync = useCartStore((s) => s.sync);

  useEffect(() => {
    if (!active || !ids) return setUnavailable([]);
    let stale = false;
    getProductsByIds(ids.split(","))
      .then((live) => {
        if (stale) return;
        sync(live);
        setUnavailable(
          ids.split(",").filter((id) => !live.some((p) => p.id === id && isAvailable(p)))
        );
      })
      // Offline: leave the bag alone. The server checks again at checkout.
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [active, ids, sync]);

  return unavailable;
}

export function BagDrawer() {
  const { isOpen, close, lines, removeLines } = useCartStore();
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const unavailable = useBagCheck(isOpen);
  const buyable = lines.filter((l) => !unavailable.includes(l.productId));

  // A native modal dialog gives us the focus trap and Escape key.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (isOpen && !d.open) d.showModal();
    if (!isOpen && d.open) d.close();
    document.documentElement.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [isOpen]);
  useEffect(() => close(), [pathname, close]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="bag-title"
      onClose={close}
      onClick={(e) => e.target === ref.current && close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-background p-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-outline-variant py-3 pl-5 pr-3">
          <h2 id="bag-title" className="font-display text-lg font-semibold">
            Your bag{lines.length > 0 && ` (${lines.length})`}
          </h2>
          <button type="button" onClick={close} aria-label="Close bag" className="flex h-11 w-11 items-center justify-center">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {lines.length === 0 ? (
            <div className="flex flex-col items-start gap-4 py-10">
              <p>There’s nothing in your bag yet.</p>
              <ButtonLink href="/products" onClick={close}>
                Shop all
              </ButtonLink>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {lines.map((l) => {
                const gone = unavailable.includes(l.productId);
                return (
                  <li key={l.productId} className="flex gap-4 py-4">
                    <Link
                      href={`/products/${l.slug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="relative h-28 w-[88px] flex-shrink-0 bg-surface-container"
                    >
                      {l.image && (
                        <Image src={l.image} alt="" fill sizes="88px" className={gone ? "object-cover opacity-40" : "object-cover"} />
                      )}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link href={`/products/${l.slug}`} className="font-semibold leading-snug hover:underline">
                        {l.title}
                      </Link>
                      <p className="mt-1 text-sm text-on-surface-variant">
                        Size {l.sizeLabel}, {l.condition}
                      </p>
                      {gone && <p className="mt-1 text-sm font-semibold text-error">No longer available</p>}
                      <div className="mt-auto flex items-center justify-between">
                        <span className="font-semibold">{formatGBP(l.pricePence)}</span>
                        <button
                          type="button"
                          onClick={() => removeLines([l.productId])}
                          aria-label={`Remove ${l.title}`}
                          className="min-h-10 px-1 text-sm underline underline-offset-4"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-on-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <div className="flex items-baseline justify-between">
              <span>Subtotal</span>
              <span className="font-display text-xl font-semibold">{formatGBP(bagTotal(buyable))}</span>
            </div>
            <p className="mb-4 mt-1 text-sm text-on-surface-variant">
              Every piece is one of one. It’s held for you once you start paying.
            </p>
            {unavailable.length > 0 && (
              <Button variant="secondary" fullWidth className="mb-2" onClick={() => removeLines(unavailable)}>
                Remove unavailable pieces
              </Button>
            )}
            {buyable.length > 0 && (
              <ButtonLink href="/checkout" onClick={close} fullWidth size="lg">
                Checkout
              </ButtonLink>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
