import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { CategoryTile } from "@/components/CategoryTile";
import { GarmentFlat } from "@/components/GarmentFlat";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductCard";
import { CONDITION_GUIDE } from "@/lib/condition-guide";
import { allCategories, getCategories } from "@/lib/categories";
import { formatGBP } from "@/lib/format";
import { getShopProducts } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FACTS = [
  { title: "One of each", text: "We never restock. When it’s gone, it’s gone.", href: "/new-drops", link: "New drops" },
  { title: "Measured flat", text: "Real sizes in centimetres, not just the label.", href: "/about", link: "How we list" },
  { title: "UK delivery", text: "To England, Scotland, Wales and Northern Ireland.", href: "/shipping", link: "Delivery" },
  { title: "14 days to decide", text: "Change your mind after it arrives and send it back.", href: "/returns", link: "Returns" },
];

export default async function HomePage() {
  const [products, categories, settings] = await Promise.all([
    getShopProducts(),
    getCategories(),
    getSettings(),
  ]);
  // The shop's own photo leads, then a real piece from the rail, then a drawing.
  const lead = settings.heroImage ? null : (products.find((p) => p.featured && p.images[0]) ?? products.find((p) => p.images[0]));
  const hero = settings.heroImage?.url ?? lead?.images[0].url;
  const featured = products.filter((p) => p.featured);
  const rail = [...featured, ...products.filter((p) => !p.featured)].slice(0, 8);
  const types = allCategories(categories, products);
  const open = types.some((c) => c.count > 0);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "OnlineStore",
          name: SITE_NAME,
          url: SITE_URL,
          logo: `${SITE_URL}/brand/icon-512.png`,
          sameAs: [settings.instagram, settings.tiktok].filter(Boolean),
        }}
      />

      <section className="overflow-hidden bg-ink text-bone">
        <div className="grid lg:min-h-[min(calc(100vh-72px),860px)] lg:grid-cols-[1.2fr_1fr]">
          <div className="order-2 flex flex-col justify-end px-margin-mobile pb-12 pt-8 lg:order-1 lg:pb-16 lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))] lg:pr-6">
            <h1 className="headline text-[clamp(2.7rem,11.4vw,5rem)] lg:text-[clamp(3.75rem,6.3vw,6.75rem)]">
              Curated vintage. Individual style.
            </h1>
            <p className="mt-6 max-w-md text-lg text-bone-muted">
              Streetwear with a past. There’s only one of everything, with its real measurements and any
              flaws written down.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/products" variant="inverse" size="lg">
                Shop all
              </ButtonLink>
              <ButtonLink href="/collections" variant="inverse-outline" size="lg">
                Collections
              </ButtonLink>
            </div>
          </div>
          <div className={hero ? "relative order-1 min-h-[105vw] sm:min-h-[70vw] lg:order-2 lg:min-h-0" : "order-1 lg:order-2"}>
            {hero ? (
              <>
                <Image src={hero} alt={lead ? lead.title : ""} fill priority sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover" />
                {lead && (
                  <Link href={`/products/${lead.slug}`} className="absolute bottom-0 left-0 max-w-[85%] bg-ink px-4 py-3 hover:underline">
                    <span className="font-semibold">{lead.title}</span>
                    <span className="ml-3 text-bone-muted">{formatGBP(lead.pricePence)}</span>
                  </Link>
                )}
              </>
            ) : (
              <div className="flat flex h-full items-center justify-center px-6 pt-8 lg:px-10 lg:py-10">
                <GarmentFlat category="jackets" named={["chest", "length", "sleeve"]} className="h-auto w-full max-w-[420px] lg:max-h-[720px] lg:max-w-[600px]" />
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Good to know" className="border-b border-outline-variant">
        <ul className="wrap grid grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <li key={f.title} className="border-outline-variant py-7 max-lg:odd:border-r max-lg:odd:pr-4 max-lg:even:pl-4 max-lg:[&:nth-child(n+3)]:border-t lg:border-r lg:px-7 lg:py-10 lg:first:pl-0 lg:last:border-0 lg:last:pr-0">
              <h2 className="font-display text-lg font-bold leading-tight lg:text-xl">{f.title}</h2>
              <p className="mt-2 text-[15px] text-on-surface-variant">{f.text}</p>
              <Link href={f.href} className="text-link mt-2 inline-block py-1.5 text-[15px]">
                {f.link}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap py-16 lg:py-24">
        {rail.length ? (
          <>
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="headline text-4xl lg:text-6xl">On the rail</h2>
              <Link href="/products" className="flex items-center gap-2 whitespace-nowrap pb-1 font-semibold hover:underline">
                See all {products.length} <Icon name="arrow_forward" size={20} />
              </Link>
            </div>
            <ProductGrid products={rail} />
          </>
        ) : (
          <div className="grid bg-accent text-on-accent lg:grid-cols-[1.3fr_1fr]">
            <div className="flex flex-col items-start justify-center p-7 sm:p-12 lg:p-16">
              <h2 className="headline text-4xl lg:text-6xl">The first drop is on its way</h2>
              <p className="mt-5 max-w-md text-lg">
                There’ll be one of each piece, so it pays to be early. Leave your email and we’ll tell you when they land.
              </p>
              <ButtonLink href="#newsletter" variant="inverse" size="lg" className="mt-7">
                Tell me first
              </ButtonLink>
            </div>
            <div className="flat-dark flex justify-center px-8 pb-10 [--flat-panel:theme(colors.ink)] lg:items-center lg:py-12">
              <GarmentFlat category="sweatshirts-hoodies" className="h-64 w-auto lg:h-[400px]" />
            </div>
          </div>
        )}
      </section>

      <section className="wrap pb-16 lg:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 className="headline text-4xl lg:text-6xl">{open ? "Shop by type" : "What we collect"}</h2>
          <p className="max-w-sm text-on-surface-variant lg:pb-1.5">
            {open ? "A collection opens when there’s something in it." : "Each one opens when its first piece lands."}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 lg:gap-y-10">
          {types.map((c) => (
            <li key={c.slug}>
              <CategoryTile {...c} />
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-ink text-bone">
        <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="flat flex justify-center">
            <GarmentFlat category="vintage-tees" named={["shoulder", "chest", "length", "sleeve"]} className="h-auto w-full max-w-[480px]" />
          </div>
          <div>
            <h2 className="headline text-4xl lg:text-6xl">Ignore the label. Check the tape.</h2>
            <p className="mt-6 max-w-lg text-lg text-bone-muted">
              A vintage large can fit like a small. So we lay each piece flat, measure it, and put the numbers on
              its page.
            </p>
            <ol className="mt-8 max-w-lg">
              {["Lay something you already like flat.", "Measure it pit to pit, then top to hem.", "Compare it with the numbers on the page."].map((t, i) => (
                <li key={t} className="flex items-baseline gap-5 border-t border-ink-line py-4 text-lg last:border-b">
                  <span className="font-display font-bold tabular-nums text-accent-light">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="wrap py-16 lg:py-24">
        <h2 className="headline max-w-4xl text-4xl lg:text-6xl">Three grades. Every flaw listed.</h2>
        <dl className="mt-10 grid gap-px bg-outline-variant md:grid-cols-3">
          {CONDITION_GUIDE.map((c, i) => (
            <div key={c.label} className="flex flex-col bg-background py-6 md:px-7 md:first:pl-0 md:last:pr-0">
              {/* Three marks for the best grade, one for the most worn. */}
              <span aria-hidden="true" className="mb-6 flex gap-1.5 md:mb-14">
                {[0, 1, 2].map((n) => (
                  <span key={n} className={n < 3 - i ? "h-2 w-9 bg-accent" : "h-2 w-9 bg-surface-container-high"} />
                ))}
              </span>
              <dt className="font-display text-2xl font-bold">{c.label}</dt>
              <dd className="mt-2 max-w-xs text-on-surface-variant">{c.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
