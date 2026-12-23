"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useCartStore } from "@/lib/cart-store";
import { useHydrated } from "@/lib/use-hydrated";
import { Icon } from "./Icon";

const NAV = [
  { href: "/products", label: "Shop all" },
  { href: "/new-drops", label: "New drops" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
];
const SECONDARY = [
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account", label: "Account" },
  { href: "/contact", label: "Contact" },
];

const iconLink =
  "h-11 w-11 items-center justify-center text-bone transition-colors hover:text-accent-light";

export function Header({ announcement, announcementHref, sale, categories }: { announcement: string; announcementHref?: string; /** Adds "Sale" to the menu. */ sale?: boolean; /** Listed in the phone menu. */ categories: { slug: string; title: string }[] }) {
  const nav = sale ? [...NAV.slice(0, 3), { href: "/sale", label: "Sale" }, NAV[3]] : NAV;
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const openBag = useCartStore((s) => s.open);
  const count = useCartStore((s) => s.lines.length);
  const hydrated = useHydrated();
  const shown = hydrated ? count : 0;

  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    // Tabbing out of the menu, or tapping the page behind it, closes it too.
    const onLeave = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onLeave);
    document.addEventListener("pointerdown", onLeave);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onLeave);
      document.removeEventListener("pointerdown", onLeave);
    };
  }, [menuOpen]);

  return (
    <header ref={header} className="sticky top-0 z-40 bg-ink text-bone">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-bone focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      {announcement && (
        <p className="border-b border-ink-line px-4 py-2 text-center text-sm">
          {announcementHref ? (
            <Link href={announcementHref} className="underline decoration-bone-muted underline-offset-4 hover:decoration-bone">
              {announcement}
            </Link>
          ) : (
            announcement
          )}
        </p>
      )}

      {/* On a phone the logo sits in the middle, with the menu to its left. */}
      <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:flex lg:h-[72px] lg:justify-between">
        <div className="-ml-2.5 flex lg:hidden">
          <button
            ref={menuButton}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
            className={clsx(iconLink, "flex")}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <Link href="/search" aria-label="Search" className={clsx(iconLink, "flex")}>
            <Icon name="search" />
          </Link>
        </div>
        <Link href="/" className="flex items-center gap-2 lg:gap-3" aria-label="Vertex Vintage home">
          <Image src="/brand/mark.png" alt="" width={444} height={276} priority className="hidden h-10 w-auto lg:block" />
          <Image
            src="/brand/wordmark.png"
            alt=""
            width={732}
            height={150}
            priority
            className="h-6 w-auto min-[360px]:h-7 lg:h-8"
          />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {nav.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className={clsx(
                "border-b py-1 text-[15px] font-medium transition-colors hover:border-bone",
                pathname === l.href ? "border-bone" : "border-transparent"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="-mr-2.5 flex items-center justify-end">
          <Link href="/search" aria-label="Search" className={clsx(iconLink, "hidden lg:flex")}>
            <Icon name="search" />
          </Link>
          <Link href="/account" aria-label="Account" className={clsx(iconLink, "hidden sm:flex")}>
            <Icon name="person" />
          </Link>
          <Link href="/wishlist" aria-label="Wishlist" className={clsx(iconLink, "flex")}>
            <Icon name="favorite" />
          </Link>
          <button
            type="button"
            onClick={openBag}
            aria-label={`Shopping bag, ${shown} ${shown === 1 ? "item" : "items"}`}
            className={clsx(iconLink, "relative flex")}
          >
            <Icon name="shopping_bag" />
            {shown > 0 && (
              <span className="absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bone px-1 text-[11px] font-bold text-ink">
                {shown}
              </span>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ink-line bg-ink px-margin-mobile pb-8 pt-2 lg:hidden"
        >
          {nav.map((l) => (
            <Link key={l.href} href={l.href} className="headline flex items-center justify-between border-b border-ink-line py-4 text-2xl">
              {l.label}
              <Icon name="arrow_forward" size={20} className="text-bone-muted" />
            </Link>
          ))}
          {categories.length > 0 && (
            <ul className="grid grid-cols-2 gap-x-6 border-b border-ink-line py-3">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="flex min-h-11 items-center">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-x-6">
            {SECONDARY.map((l) => (
              <Link key={l.href} href={l.href} className="py-3 text-bone-muted">
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
