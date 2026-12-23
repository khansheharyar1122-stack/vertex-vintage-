import type { Metadata } from "next";
import { HomeView } from "@/components/home/HomeView";
import { JsonLd } from "@/components/JsonLd";
import { getCategories } from "@/lib/categories";
import { hideDeadOffers } from "@/lib/offers";
import { getShopProducts } from "@/lib/products";
import { getPublishedReviews } from "@/lib/reviews";
import { getSettings, socialLinks } from "@/lib/settings";
import { RETURN_POLICY, STORE_ID } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Vintage Streetwear UK, One of Each | ${SITE_NAME}` },
  alternates: { canonical: "/" },
};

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
          "@id": STORE_ID,
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          url: SITE_URL,
          logo: `${SITE_URL}/brand/icon-512.png`,
          sameAs: socialLinks(settings).map((x) => x.href),
          areaServed: "GB",
          ...(settings.legalName ? { legalName: settings.legalName } : {}),
          ...(settings.contactEmail ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: settings.contactEmail } } : {}),
          hasMerchantReturnPolicy: RETURN_POLICY,
        }}
      />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: "en-GB", publisher: { "@id": STORE_ID } }} />
      <HomeView settings={{ heroImage: settings.heroImage, home: await hideDeadOffers(settings.home) }} products={products} categories={categories} reviews={reviews} />
    </>
  );
}
