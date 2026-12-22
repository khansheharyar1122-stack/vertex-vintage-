import Link from "next/link";
import { NewsletterForm } from "./NewsletterForm";

const COLUMNS = [
  {
    title: "Curated Collections",
    links: [
      { href: "/products", label: "All Technical Wear" },
      { href: "/category/sale", label: "Compression & Tees" },
      { href: "/category/trousers", label: "Performance Trousers" },
      { href: "/category/sports", label: "Athletic Outerwear" },
      { href: "/products?sort=newest", label: "New Releases" },
    ],
  },
  {
    title: "Customer Care",
    links: [
      { href: "/account", label: "Track Your Order" },
      { href: "/account", label: "Shipping & Delivery" },
      { href: "/account", label: "Exchange Portal" },
      { href: "/account", label: "Size Advisory Chart" },
      { href: "/account", label: "WhatsApp Support" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-outline-variant bg-background">
      <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
        <div className="mb-8 flex flex-col gap-3 border-b border-outline-variant pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-wide text-on-surface">
              Join the Insider Registry
            </p>
            <p className="text-xs text-on-surface-variant">
              Receive priority early access to drops before public inventory sells out.
            </p>
          </div>
          <NewsletterForm />
        </div>

        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1">
            <p className="font-display text-base font-bold uppercase tracking-wide text-on-surface">
              Trendora Athletics
            </p>
            <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
              High-performance technical apparel and performance garments crafted for unyielding
              momentum and disciplined lifestyle.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
                {col.title}
              </p>
              <ul className="mt-3 flex flex-col gap-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-on-surface-variant hover:text-on-surface"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              Region &amp; Currency
            </p>
            <p className="mt-3 text-xs text-on-surface-variant">
              Pakistan (PKR Rs.)
              <br />
              Nationwide Cash on Delivery Enabled
            </p>
            <p className="mt-3 flex items-center gap-1 text-xs text-on-surface-variant">
              Secure 256-bit checkout
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-outline-variant pt-6 text-[11px] text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Trendora Athletics. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/">Privacy Policy</Link>
            <Link href="/">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
