import type { Metadata } from "next";
import { HomeView } from "@/components/home/HomeView";
import { JsonLd } from "@/components/JsonLd";
import { getCategories } from "@/lib/categories";
import { hideDeadOffers } from "@/lib/offers";
import { getShopProducts } from "@/lib/products";
import { getPublishedReviews } from "@/lib/reviews";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [products, categories, settings, reviews] = await Promise.all([
    getShopProducts(),
    getCategories(),
    getSettings(),
    getPublishedReviews(),
  ]);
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
      <HomeView settings={{ heroImage: settings.heroImage, home: await hideDeadOffers(settings.home) }} products={products} categories={categories} reviews={reviews} />
    </>
  );
}
