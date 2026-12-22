import Image from "next/image";
import Link from "next/link";
import type { StoreSettings } from "@/types";
import { SITE_NAME, TAGLINE } from "@/lib/site";
import { CookieSettingsButton } from "./Consent";
import { NewsletterForm } from "./NewsletterForm";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/products", label: "Shop all" },
      { href: "/new-drops", label: "New drops" },
      { href: "/collections", label: "Collections" },
      { href: "/wishlist", label: "Wishlist" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/shipping", label: "Delivery" },
      { href: "/returns", label: "Returns and refunds" },
      { href: "/account", label: "Your orders" },
    ],
  },
  {
    title: "Vertex Vintage",
    links: [
      { href: "/about", label: "About us" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms and conditions" },
    ],
  },
];

export function Footer({ settings }: { settings: StoreSettings }) {
  const social = [
    { href: settings.instagram, label: "Instagram" },
    { href: settings.tiktok, label: "TikTok" },
  ].filter((s) => s.href);

  return (
    <footer className="bg-ink text-bone">
      <div className="wrap py-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-10">
            <Image src="/brand/logo.png" alt={SITE_NAME} width={1220} height={820} className="h-auto w-48" />
            <NewsletterForm />
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="mb-2 font-semibold">{col.title}</p>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="block py-1.5 text-bone-muted hover:text-bone">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-ink-line pt-6 text-sm text-bone-muted sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.legalName || SITE_NAME}. {TAGLINE}
            {settings.companyNumber && ` Company no. ${settings.companyNumber}.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {social.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="py-1 hover:text-bone">
                {s.label}
              </a>
            ))}
            <CookieSettingsButton />
            <span>Delivering across the UK. Prices in GBP.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
