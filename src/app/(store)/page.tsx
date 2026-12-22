import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { CategoryTile } from "@/components/CategoryTile";
import { ProductGrid } from "@/components/ProductCard";
import { CONDITION_GUIDE } from "@/lib/condition-guide";
import { getCategories, stockedCategories } from "@/lib/categories";
import { formatGBP } from "@/lib/format";
import { getShopProducts } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [products, categories, settings] = await Promise.all([
    getShopProducts(),
    getCategories(),
    getSettings(),
  ]);
  // The shop's own photo leads, then a real piece from the rail, then the logo.
  const lead = settings.heroImage ? null : (products.find((p) => p.featured && p.images[0]) ?? products.find((p) => p.images[0]));
  const hero = settings.heroImage?.url ?? lead?.images[0].url;
  const featured = products.filter((p) => p.featured);
  const rail = [...featured, ...products.filter((p) => !p.featured)].slice(0, 8);
  const stocked = stockedCategories(categories, products);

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

      <section className="bg-ink text-bone">
        <div className="mx-auto grid max-w-content lg:min-h-[min(80vh,780px)] lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col justify-end px-margin-mobile pb-10 pt-12 lg:px-margin lg:pb-16">
            <h1 className="headline text-[clamp(2.4rem,9.2vw,4rem)] lg:text-[clamp(3.25rem,5.3vw,5.25rem)]">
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
              <ButtonLink href="/new-drops" variant="inverse-outline" size="lg">
                New drops
              </ButtonLink>
            </div>
          </div>
          <div className="relative min-h-[88vw] sm:min-h-[60vw] lg:min-h-0">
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
              <div className="flex h-full items-center justify-center p-10">
                <Image src="/brand/mark.png" alt="" width={444} height={276} priority className="h-auto w-full max-w-lg" />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="wrap py-16 lg:py-24">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="headline text-3xl lg:text-5xl">On the rail</h2>
          {rail.length > 0 && (
            <Link href="/products" className="text-link pb-1">
              See all {products.length}
            </Link>
          )}
        </div>
        {rail.length ? (
          <ProductGrid products={rail} />
        ) : (
          <p className="max-w-md border-t border-on-surface pt-6 text-lg text-on-surface-variant">
            The first pieces are on their way. Sign up below and we’ll email you when they land.
          </p>
        )}
      </section>

      {stocked.length > 1 && (
        <section className="wrap pb-16 lg:pb-24">
          <h2 className="headline mb-8 text-3xl lg:text-5xl">Collections</h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {stocked.map((c) => (
              <li key={c.slug}>
                <CategoryTile {...c} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-outline-variant bg-surface-container-low">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:py-24">
          <div>
            <h2 className="headline text-3xl lg:text-4xl">How we grade</h2>
            <p className="mt-4 max-w-sm text-on-surface-variant">
              Vintage has lived a little. Each piece gets one of three grades, and anything worth knowing is on
              its page.
            </p>
          </div>
          <dl className="divide-y divide-outline-variant border-y border-outline-variant">
            {CONDITION_GUIDE.map((c) => (
              <div key={c.label} className="grid gap-1 py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="font-display text-lg font-bold">{c.label}</dt>
                <dd className="text-on-surface-variant">{c.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
