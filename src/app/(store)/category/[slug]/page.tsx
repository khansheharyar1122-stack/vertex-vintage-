import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductListing, type ListingSearchParams } from "@/components/ProductListing";
import { getCategoryBySlug } from "@/lib/categories";

// Fallback copy ONLY (title/description text, never product/customer data)
// for the four routes this storefront ships navigation for, used when the
// store owner hasn't seeded a matching Firestore `categories` doc yet.
// Firestore is always checked first and wins when present.
const ROUTE_FALLBACK: Record<string, { title: string; description: string }> = {
  "t-shirts": {
    title: "T-Shirts",
    description: "Cotton tees, dri-fit tees, oversized and regular fits, graphic and plain.",
  },
  trousers: {
    title: "Trousers",
    description: "Dri-fit, casual, track pants, joggers and relaxed fits.",
  },
  sports: {
    title: "Sports & Activewear",
    description: "Training wear and activewear built for high-output sessions.",
  },
  sale: {
    title: "Sale & Clearance",
    description: "Discounted technical pieces while stock lasts.",
  },
};

async function resolveMeta(slug: string) {
  const category = await getCategoryBySlug(slug);
  if (category) return { title: category.title, description: category.description };
  return ROUTE_FALLBACK[slug] ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const meta = await resolveMeta(params.slug);
  return { title: meta?.title ?? "Category", description: meta?.description };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: ListingSearchParams;
}) {
  const meta = await resolveMeta(params.slug);
  if (!meta) notFound();

  const isSale = params.slug === "sale";

  return (
    <ProductListing
      title={meta.title}
      description={meta.description}
      category={isSale ? undefined : params.slug}
      searchParams={isSale ? { ...searchParams, sale: "1" } : searchParams}
    />
  );
}
