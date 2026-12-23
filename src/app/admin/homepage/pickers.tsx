"use client";

import Image from "next/image";
import { useState } from "react";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { Select } from "@/components/admin/ui";
import { formatGBP } from "@/lib/format";
import type { Category, Product } from "@/types";

const OTHER = "other";

/** Pick a page by name. Typing an address is only for links elsewhere. */
export function LinkPicker({ label, value, categories, onChange }: { label: string; value: string; categories: Category[]; onChange: (href: string) => void }) {
  const pages = [
    { value: "/products", label: "All pieces" },
    { value: "/new-drops", label: "New drops" },
    { value: "/sale", label: "Sale" },
    { value: "/collections", label: "Collections" },
    ...categories.filter((c) => c.active).map((c) => ({ value: `/category/${c.slug}`, label: c.title })),
    { value: "/reviews", label: "Reviews" },
    { value: "/about", label: "About us" },
    { value: "#newsletter", label: "Email sign-up" },
  ];
  const known = !value || pages.some((p) => p.value === value);
  const [typing, setTyping] = useState(!known);
  return (
    <div className="grid gap-3">
      <Select
        label={label}
        value={typing ? OTHER : value}
        onChange={(e) => {
          setTyping(e.target.value === OTHER);
          if (e.target.value !== OTHER) onChange(e.target.value);
        }}
        options={[{ value: "", label: "Nowhere" }, ...pages, { value: OTHER, label: "Another address" }]}
      />
      {typing && <Field label="Address" placeholder="https://" value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

/** Choose pieces from what's on sale now. The order they're picked in is the order shown. */
export function PiecePicker({ label, hint, ids, max, products, onChange }: { label: string; hint?: string; ids: string[]; max: number; products: Product[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = products.filter((p) => words.every((w) => `${p.title} ${p.brand} ${p.sku}`.toLowerCase().includes(w)));
  const live = ids.filter((id) => products.some((p) => p.id === id));
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      {hint && <p className="mb-2 text-sm text-on-surface-variant">{hint}</p>}
      {products.length === 0 ? (
        <p className="border border-dashed border-outline p-4 text-on-surface-variant">Nothing is on sale yet. Publish a product and it appears here.</p>
      ) : (
        <div className="border border-outline-variant">
          <input type="search" aria-label="Find a piece" placeholder="Find a piece" value={q} onChange={(e) => setQ(e.target.value)} className="w-full border-b border-outline-variant bg-transparent px-3.5 py-3" />
          <ul className="max-h-72 overflow-y-auto">
            {list.map((p) => {
              const at = live.indexOf(p.id);
              return (
                <li key={p.id} className="border-b border-outline-variant last:border-0">
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-3 py-1.5 hover:bg-surface-container-low">
                    <input
                      type="checkbox"
                      className="h-5 w-5 flex-shrink-0 accent-accent"
                      checked={at >= 0}
                      onChange={(e) => onChange(!e.target.checked ? live.filter((x) => x !== p.id) : max === 1 ? [p.id] : [...live, p.id].slice(0, max))}
                    />
                    <span className="relative h-11 w-9 flex-shrink-0 bg-surface-container">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="36px" className="object-cover" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{p.title}</span>
                      <span className="block text-sm text-on-surface-variant">{formatGBP(p.pricePence)}</span>
                    </span>
                    {at >= 0 && max > 1 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-semibold text-bone">{at + 1}</span>}
                  </label>
                </li>
              );
            })}
            {!list.length && <li className="p-4 text-on-surface-variant">No piece matches.</li>}
          </ul>
        </div>
      )}
      {live.length > 0 && max > 1 && (
        <button type="button" onClick={() => onChange([])} className="mt-2 flex min-h-10 items-center gap-1.5 text-sm underline underline-offset-4">
          <Icon name="close" size={16} /> Clear all {live.length}
        </button>
      )}
    </fieldset>
  );
}
