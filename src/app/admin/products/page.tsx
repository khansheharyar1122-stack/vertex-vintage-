"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAdminData } from "@/components/admin/AdminShell";
import { Loading, PageHead, STOCK_LABELS, StockBadge } from "@/components/admin/ui";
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
          <ButtonLink href="/admin/categories" variant="secondary">
            Categories
          </ButtonLink>
          <ButtonLink href="/admin/products/new">Add a product</ButtonLink>
        </div>
      </PageHead>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
        <input type="search" aria-label="Search products" placeholder="Title, brand or VTX number" value={q} onChange={(e) => setQ(e.target.value)} className="field" />
        <select aria-label="Show" value={view} onChange={(e) => setView(e.target.value)} className="field min-h-[50px]">
          <option value="">All products</option>
          <option value="draft">Drafts</option>
          {STOCK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STOCK_LABELS[s]}
            </option>
          ))}
          <option value="archived">Archived</option>
        </select>
      </div>
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : !shown.length ? (
        <p className="py-10 text-on-surface-variant">
          {data.length ? "No products match." : "No products yet. Add your first piece to get going."}
        </p>
      ) : (
        <ul className="divide-y divide-outline-variant border-y border-outline-variant">
          {shown.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-3 hover:bg-surface-container-low">
                <span className="relative h-20 w-16 flex-shrink-0 bg-surface-container">
                  {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.title}</span>
                  <span className="text-sm text-on-surface-variant">
                    {p.sku}, {formatGBP(p.pricePence)}
                  </span>
                </span>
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
