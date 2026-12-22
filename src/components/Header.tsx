"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
import { useCartStore } from "@/lib/cart-store";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop All" },
  { href: "/category/t-shirts", label: "T-Shirts" },
  { href: "/category/trousers", label: "Trousers" },
  { href: "/category/sports", label: "Sports" },
  { href: "/products?sort=newest", label: "New Arrivals" },
  { href: "/products?sort=best-selling", label: "Best Sellers" },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const openCart = useCartStore((s) => s.open);
  const itemCount = useCartStore((s) => s.itemCount());

  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="hidden items-center justify-center bg-accent px-4 py-2 text-center text-[11px] font-display font-semibold uppercase tracking-wide text-on-accent sm:flex">
        Free nationwide delivery on orders over Rs. 3,500 &middot; Cash on delivery available
      </div>

      <div className="mx-auto flex max-w-content items-center justify-between gap-4 border-b border-outline-variant px-margin-mobile py-4 lg:px-margin">
        <Link href="/" className="font-display text-lg font-bold tracking-wide text-on-surface">
          TRENDORA <span className="text-accent">ATHLETICS</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant transition-colors hover:text-on-surface"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/category/sale"
            className="font-display text-xs font-semibold uppercase tracking-wide text-accent"
          >
            Sale
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high"
          >
            <Icon name="search" />
          </Link>
          <Link
            href="/account"
            aria-label="Account"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high sm:flex"
          >
            <Icon name="person" />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high sm:flex"
          >
            <Icon name="favorite" />
          </Link>
          <button
            type="button"
            aria-label="Open cart"
            onClick={openCart}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high"
          >
            <Icon name="shopping_bag" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent">
                {itemCount}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high lg:hidden"
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="flex flex-col border-b border-outline-variant bg-background px-margin-mobile py-3 lg:hidden">
          {[...NAV_LINKS, { href: "/category/sale", label: "Sale" }].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="border-b border-outline-variant/40 py-3 font-display text-sm font-semibold uppercase tracking-wide text-on-surface last:border-none"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
