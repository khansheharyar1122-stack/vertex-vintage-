import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { JsonLd } from "@/components/JsonLd";
import { PageWrap } from "@/components/PageWrap";
import { GUIDES, guideBySlug } from "@/content/guides";
import { menuCategories } from "@/lib/menu";
import { breadcrumbJsonLd, STORE_ID } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// Don't add dynamicParams = false: after an admin save clears the cache, Next then answers 404 for these pages.
export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  const path = `/guides/${g.slug}`;
  return {
    title: g.metaTitle,
    description: g.description,
    alternates: { canonical: path },
    openGraph: { type: "article", title: g.metaTitle, description: g.description, url: path, publishedTime: g.published, modifiedTime: g.updated, images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: SITE_NAME }] },
  };
}

const date = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function GuidePage({ params }: Props) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const shop = await menuCategories();
  const url = `${SITE_URL}/guides/${g.slug}`;
  const store = { "@type": "OnlineStore", "@id": STORE_ID, name: SITE_NAME, url: SITE_URL };
  return (
    <PageWrap className="pt-5 lg:pt-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.title,
          description: g.description,
          datePublished: g.published,
          dateModified: g.updated,
          inLanguage: "en-GB",
          mainEntityOfPage: url,
          image: `${SITE_URL}/brand/og.png`,
          author: store,
          publisher: store,
        }}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: "Guides", path: "/guides" }, { name: g.title, path: `/guides/${g.slug}` }])} />
      <nav aria-label="Breadcrumb" className="text-sm text-on-surface-variant">
        <Link href="/guides" className="inline-block py-2 hover:underline">
          Guides
        </Link>
      </nav>
      <div className="mb-8 border-b border-outline-variant pb-6 lg:mb-12 lg:pb-8">
        <h1 className="headline max-w-4xl text-balance text-[2rem] sm:text-4xl lg:text-[3.25rem]">{g.title}</h1>
        <p className="mt-3 text-sm text-on-surface-variant">
          By {SITE_NAME}, updated <time dateTime={g.updated}>{date(g.updated)}</time>
        </p>
      </div>
      <div className="grid gap-12 lg:grid-cols-[1fr_280px] lg:gap-16">
        <article className="prose-page min-w-0">
          <g.Body />
          <h2>Sources</h2>
          <ul className="text-[15px]">
            {g.sources.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </article>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="mb-2 font-display text-lg font-semibold">More guides</h2>
          <ul>
            {GUIDES.filter((o) => o.slug !== g.slug).map((o) => (
              <li key={o.slug} className="border-t border-outline-variant">
                <Link href={`/guides/${o.slug}`} className="block py-3 text-[15px] leading-snug hover:underline">
                  {o.title}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="mb-3 mt-8 font-display text-lg font-semibold">In the shop</h2>
          <ul className="mb-4">
            {shop.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="text-link inline-block py-1.5">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink href="/products" variant="secondary">
            Shop all
          </ButtonLink>
        </aside>
      </div>
    </PageWrap>
  );
}
