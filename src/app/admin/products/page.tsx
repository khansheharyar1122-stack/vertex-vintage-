"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAdminData } from "@/components/admin/AdminShell";
import { Blank, Loading, PageHead, SearchBox, STOCK_LABELS, StockBadge, Tabs } from "@/components/admin/ui";
import { Badge } from "@/components/Badge";
import { ButtonLink } from "@/components/Button";
import { listProducts } from "@/lib/actions/admin";
import { formatGBP } from "@/lib/format";
import { matchesSearch } from "@/lib/products";
import { effectiveStock } from "@/lib/stock";
import { STOCK_STATUSES, type Product } from "@/types";

// "Available" here means a shopper could buy it, matching the dashboard count.
const inView = (p: Product, view: string) => {
  if (view === "draft" || view === "archived") return p.publication === view && effectiveStock(p) === "available";
  if (view === "available") return p.publication === "published" && effectiveStock(p) === "available";
  return !view || effectiveStock(p) === view;
};

function Products() {
  const { data, error, reload } = useAdminData(listProducts);
  const [view, setView] = useState(useSearchParams().get("view") ?? "");
  const [q, setQ] = useState("");
  const shown = data?.filter((p) => inView(p, view) && matchesSearch(p, q)) ?? [];

  return (
    <>
      <PageHead title="Products">
        <div className="flex gap-2">
          <ButtonLink href="/admin/categories" variant="secondary" className="lg:hidden">
            Categories
          </ButtonLink>
          <ButtonLink href="/admin/products/new">Add a product</ButtonLink>
        </div>
      </PageHead>
      <Tabs
        label="Show"
        value={view}
        onChange={setView}
        tabs={[["", "All"], ["available", "On sale"], ["draft", "Drafts"], ...STOCK_STATUSES.slice(1).map((s) => [s, STOCK_LABELS[s]]), ["archived", "Archived"]].map(([value, label]) => ({
          value,
          label,
          count: data?.filter((p) => inView(p, value)).length,
        }))}
      />
      <SearchBox label="Search products" placeholder="Title, brand or VTX number" value={q} onChange={(e) => setQ(e.target.value)} />
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : !data.length ? (
        <Blank icon="tag" title="Add your first piece" action={<ButtonLink href="/admin/products/new">Add a product</ButtonLink>}>
          You’ll need its photos, a tape measure and a price. Save it as a draft and finish later if you like.
        </Blank>
      ) : !shown.length ? (
        <p className="py-10 text-on-surface-variant">{q.trim() ? "No products match." : "Nothing here right now."}</p>
      ) : (
        <ul className="divide-y divide-outline-variant rounded border border-outline-variant bg-surface-container-lowest">
          {shown.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 px-4 py-3 hover:bg-surface-container-low lg:grid-cols-[64px_2fr_1fr_1fr_7rem] lg:px-6">
                <span className="relative h-20 w-16 bg-surface-container">
                  {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{p.title || "Untitled"}</span>
                  <span className="text-sm text-on-surface-variant">
                    {p.sku}
                    <span className="lg:hidden">, {formatGBP(p.pricePence)}</span>
                  </span>
                </span>
                <span className="hidden text-on-surface-variant lg:block">
                  {p.sizeLabel && `Size ${p.sizeLabel}, `}
                  {p.condition}
                </span>
                <span className="hidden font-semibold tabular-nums lg:block">{formatGBP(p.pricePence)}</span>
                <span className="flex flex-col items-end gap-1">
                  {p.publication !== "published" && <Badge>{p.publication === "draft" ? "Draft" : "Archived"}</Badge>}
                  {(p.publication === "published" || effectiveStock(p) !== "available") && <StockBadge status={effectiveStock(p)} />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ProductsPage() {
  return (
    <Suspense>
      <Products />
    </Suspense>
  );
}
