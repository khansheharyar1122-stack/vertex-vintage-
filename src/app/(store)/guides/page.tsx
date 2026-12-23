import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { PageWrap } from "@/components/PageWrap";
import { GUIDES } from "@/content/guides";

export const metadata: Metadata = {
  title: "Vintage Clothing Guides: Sizing, Dating and Care",
  description: "Plain guides to buying and looking after vintage clothes: how to measure them, how old sizes compare, how to check their age and how to wash them.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <PageWrap>
      <PageTitle title="Guides">Buying vintage well, and making it last.</PageTitle>
      <ul className="grid gap-x-10 md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug} className="relative border-t border-on-surface pb-9 pt-5 first:border-0 first:pt-0 md:[&:nth-child(2)]:border-0 md:[&:nth-child(2)]:pt-0">
            <h2 className="font-display text-xl font-semibold leading-snug">
              <Link href={`/guides/${g.slug}`} className="after:absolute after:inset-0 hover:underline">
                {g.title}
              </Link>
            </h2>
            <p className="mt-2 max-w-prose text-on-surface-variant">{g.summary}</p>
          </li>
        ))}
      </ul>
    </PageWrap>
  );
}
