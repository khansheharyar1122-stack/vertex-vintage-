import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { drawnKeys, GarmentFlat } from "@/components/GarmentFlat";
import { JsonLd } from "@/components/JsonLd";
import { Price } from "@/components/Price";
import { ProductGrid } from "@/components/ProductCard";
import { CONDITION_GUIDE } from "@/lib/condition-guide";
import { getCategories } from "@/lib/categories";
import { formatGBP } from "@/lib/format";
import { getProductBySlug, getShopProducts } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import { effectiveStock } from "@/lib/stock";
import { productInquiryLink } from "@/lib/whatsapp";
import { MEASUREMENT_LABELS, type MeasurementKey } from "@/types";
import { Gallery } from "./Gallery";
import { BuyBox } from "./BuyBox";

// Stock is one of one, so this page is never served from a cache.
export const dynamic = "force-dynamic";

const load = cache(getProductBySlug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return {};
  const title = p.brand && !p.title.toLowerCase().includes(p.brand.toLowerCase()) ? `${p.brand} ${p.title}` : p.title;
  const facts = `Size ${p.sizeLabel}, ${p.condition.toLowerCase()} condition, ${formatGBP(p.pricePence)}.`;
  const description = `${facts} ${p.description}`.replace(/\s+/g, " ").slice(0, 158);
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, description, url: `/products/${p.slug}`, images: p.images.slice(0, 4).map((i) => i.url) },
  };
}

const inches = (cm: number) => (cm / 2.54).toFixed(1).replace(/\.0$/, "");

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const [others, categories, settings] = await Promise.all([
    getShopProducts(),
    getCategories(),
    getSettings(),
  ]);
  // The same kind of piece first, topped up from the rest of the shop.
  const related = others
    .filter((o) => o.id !== p.id)
    .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category))
    .slice(0, 4);
  const category = categories.find((c) => c.slug === p.category && c.active);
  const stock = effectiveStock(p);
  const url = `${SITE_URL}/products/${p.slug}`;
  const measured = (Object.keys(MEASUREMENT_LABELS) as MeasurementKey[]).filter((k) => p.measurements[k]);
  const onDrawing = drawnKeys(p.category).some((k) => p.measurements[k]);
  const methods = settings.shippingMethods.filter((m) => m.active);
  const cheapest = methods.length ? Math.min(...methods.map((m) => m.pricePence)) : null;
  const whatsapp = productInquiryLink(p.title, p.sku);
  const facts = [
    ["Brand", p.brand],
    ["Label size", p.sizeLabel],
    ["Colour", p.colour],
    ["For", { unisex: "Anyone (unisex)", men: "Men", women: "Women" }[p.audience]],
    ["Item number", p.sku],
  ].filter(([, v]) => v);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.title,
          description: p.description,
          sku: p.sku,
          image: p.images.map((i) => i.url),
          url,
          ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
          ...(p.colour ? { color: p.colour } : {}),
          size: p.sizeLabel,
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "GBP",
            price: (p.pricePence / 100).toFixed(2),
            itemCondition: "https://schema.org/UsedCondition",
            availability: `https://schema.org/${stock === "available" ? "InStock" : stock === "reserved" ? "LimitedAvailability" : "SoldOut"}`,
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Shop all", item: `${SITE_URL}/products` },
            ...(category ? [{ name: category.title, item: `${SITE_URL}/category/${category.slug}` }] : []),
            { name: p.title, item: url },
          ].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })),
        }}
      />

      <PageWrap className="pt-5 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-on-surface-variant">
          <Link href="/products" className="py-2 hover:underline">
            Shop all
          </Link>
          {category && (
            <>
              <span aria-hidden="true"> / </span>
              <Link href={`/category/${category.slug}`} className="py-2 hover:underline">
                {category.title}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <Gallery images={p.images.map((i) => i.url)} title={p.title} category={p.category} />

          <div className="md:sticky md:top-24 md:self-start">
            <h1 className="headline text-[1.75rem] lg:text-4xl">{p.title}</h1>
            <p className="mt-2.5 font-display text-xl font-semibold">
              <Price product={p} />
            </p>
            <p className="mt-2 text-on-surface-variant">
              Size {p.sizeLabel}, {p.condition} condition
            </p>

            <div className="mt-6">
              <BuyBox product={p} />
            </div>
            <ul className="mt-5 divide-y divide-outline-variant border-y border-outline-variant text-sm">
              {cheapest != null && (
                <li className="flex items-center justify-between gap-4 py-1">
                  <span>{cheapest ? `UK delivery from ${formatGBP(cheapest)}` : "Free UK delivery"}</span>
                  <Link href="/shipping" className="text-link py-2.5">
                    Delivery
                  </Link>
                </li>
              )}
              <li className="flex items-center justify-between gap-4 py-1">
                <span>14 days to change your mind</span>
                <Link href="/returns" className="text-link py-2.5">
                  Returns
                </Link>
              </li>
            </ul>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-link mt-4 inline-block py-2 text-sm">
                Ask about this piece on WhatsApp
              </a>
            )}

            {p.description && <p className="mt-8 whitespace-pre-line leading-relaxed">{p.description}</p>}

            <Section title="Measurements">
              {measured.length ? (
                <>
                  {onDrawing && (
                    <figure className="flat mb-4 bg-surface-container-low p-5">
                      <GarmentFlat category={p.category} measurements={p.measurements} className="mx-auto h-auto w-full max-w-[400px]" />
                      <figcaption className="mt-3 text-center text-sm text-on-surface-variant">
                        The drawing shows where we measure, not this exact piece.
                      </figcaption>
                    </figure>
                  )}
                  <table className="w-full text-left">
                    <tbody>
                      {measured.map((k) => (
                        <tr key={k} className="border-b border-outline-variant last:border-0">
                          <th scope="row" className="py-2 font-normal text-on-surface-variant">
                            {MEASUREMENT_LABELS[k]}
                          </th>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {p.measurements[k]} cm
                            <span className="ml-3 inline-block w-14 font-normal text-on-surface-variant">
                              {inches(p.measurements[k]!)} in
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 text-sm text-on-surface-variant">
                    Taken with the garment laid flat. Vintage sizing varies, so measure something you own and
                    compare.
                  </p>
                </>
              ) : (
                <p className="text-on-surface-variant">Ask us and we’ll measure it for you.</p>
              )}
            </Section>

            <Section title={`Condition: ${p.condition}`}>
              <p>{CONDITION_GUIDE.find((c) => c.label === p.condition)?.meaning}</p>
              {p.flaws.length > 0 && (
                <>
                  <p className="mt-3 font-semibold">Worth knowing</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {p.flaws.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </>
              )}
            </Section>

            <Section title="Details">
              <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
                {facts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-on-surface-variant">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section title="Delivery and returns">
              {methods.length > 0 && (
                <ul className="mb-3 space-y-1">
                  {methods.map((m) => (
                    <li key={m.id}>
                      {m.name}, {m.pricePence ? formatGBP(m.pricePence) : "free"}
                      {m.estimate && <span className="text-on-surface-variant"> ({m.estimate})</span>}
                    </li>
                  ))}
                  {settings.freeShippingOverPence != null && (
                    <li>Free on orders of {formatGBP(settings.freeShippingOverPence)} or more</li>
                  )}
                </ul>
              )}
              <p>
                We deliver within the UK. Change your mind within 14 days of it arriving and you can send it
                back.{" "}
                <Link href="/returns" className="text-link">
                  How returns work
                </Link>
              </p>
            </Section>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="headline mb-7 text-[1.75rem] lg:text-4xl">You might also like</h2>
            <ProductGrid products={related} invite />
          </section>
        )}
      </PageWrap>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7 border-t border-on-surface pt-4">
      <h2 className="mb-3 font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
