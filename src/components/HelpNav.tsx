"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/contact", label: "Contact" },
  { href: "/shipping", label: "Delivery" },
  { href: "/returns", label: "Returns and refunds" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms and conditions" },
];

export function HelpNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Help pages" className="min-w-0 lg:sticky lg:top-28 lg:self-start">
      <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none] max-lg:-mx-margin-mobile max-lg:px-margin-mobile lg:flex-col lg:gap-0">
        {PAGES.map((p) => {
          const here = pathname === p.href;
          return (
            <li key={p.href} className="flex-shrink-0">
              <Link
                href={p.href}
                aria-current={here ? "page" : undefined}
                className={clsx(
                  "block whitespace-nowrap border px-3.5 py-2.5 text-sm lg:border-0 lg:border-l-2 lg:py-2 lg:pl-4 lg:text-base",
                  here ? "border-on-surface font-semibold max-lg:bg-ink max-lg:text-bone" : "border-outline-variant text-on-surface-variant hover:text-on-surface"
                )}
              >
                {p.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
