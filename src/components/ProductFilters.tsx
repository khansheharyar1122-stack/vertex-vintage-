"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { CONDITIONS } from "@/types";
import { Icon } from "./Icon";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
];
const AUDIENCE = [
  { value: "", label: "Everything" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
];

const chip = (on: boolean) =>
  clsx(
    "min-h-10 rounded-[2px] border px-3 text-sm",
    on ? "border-ink bg-ink text-bone" : "border-outline-variant bg-surface-container-lowest hover:border-on-surface"
  );

export function ProductFilters({
  sizes,
  categories,
  count,
  children,
}: {
  sizes: string[];
  /** Left out on category pages, where the category is already chosen. */
  categories?: { slug: string; title: string }[];
  count: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const get = (k: string) => params.get(k) ?? "";
  const list = (k: string) => get(k).split(",").filter(Boolean);

  function set(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
    const q = next.toString();
    start(() => router.push(q ? `${pathname}?${q}` : pathname, { scroll: false }));
  }
  const toggle = (k: string, v: string) => {
    const now = list(k);
    set({ [k]: (now.includes(v) ? now.filter((x) => x !== v) : [...now, v]).join(",") });
  };

  const keys = ["for", "category", "size", "condition", "min", "max", "available"];
  const active = keys.reduce((n, k) => n + (k === "size" || k === "condition" ? list(k).length : get(k) ? 1 : 0), 0);

  return (
    <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-3 border-y border-outline-variant py-2 lg:col-span-2 lg:mb-8">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="filters"
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-11 items-center gap-2 font-semibold lg:hidden"
        >
          <Icon name="tune" size={20} /> Filter{active > 0 && ` (${active})`}
        </button>
        <p aria-live="polite" className="text-sm text-on-surface-variant">
          {count} {count === 1 ? "piece" : "pieces"}
        </p>
        <label className="flex min-w-0 max-w-full items-center gap-2 text-sm">
          <span className="hidden sm:inline">Sort by</span>
          <select
            aria-label="Sort by"
            value={get("sort") || "newest"}
            onChange={(e) => set({ sort: e.target.value === "newest" ? "" : e.target.value })}
            className="min-h-11 min-w-0 max-w-full bg-transparent pr-1 text-base font-semibold"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div id="filters" className={clsx("mb-8 flex-col gap-7 lg:flex", open ? "flex" : "hidden")}>
        <Group label="Shop for">
          {AUDIENCE.map((a) => (
            <button key={a.label} type="button" aria-pressed={get("for") === a.value} className={chip(get("for") === a.value)} onClick={() => set({ for: a.value })}>
              {a.label}
            </button>
          ))}
        </Group>
        {categories && categories.length > 1 && (
          <Group label="Category">
            {categories.map((c) => (
              <button key={c.slug} type="button" aria-pressed={get("category") === c.slug} className={chip(get("category") === c.slug)} onClick={() => set({ category: get("category") === c.slug ? "" : c.slug })}>
                {c.title}
              </button>
            ))}
          </Group>
        )}
        {sizes.length > 0 && (
          <Group label="Label size">
            {sizes.map((s) => (
              <button key={s} type="button" aria-pressed={list("size").includes(s)} className={chip(list("size").includes(s))} onClick={() => toggle("size", s)}>
                {s}
              </button>
            ))}
          </Group>
        )}
        <Group label="Condition">
          {CONDITIONS.map((c) => (
            <button key={c} type="button" aria-pressed={list("condition").includes(c)} className={chip(list("condition").includes(c))} onClick={() => toggle("condition", c)}>
              {c}
            </button>
          ))}
        </Group>
        <form
          key={`${get("min")}-${get("max")}`}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            set({ min: String(f.get("min")), max: String(f.get("max")) });
          }}
        >
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Price (£)</legend>
            <div className="flex items-center gap-2">
              <input name="min" type="number" min="0" inputMode="numeric" aria-label="Lowest price" placeholder="From" defaultValue={get("min")} className="field min-w-0 !py-2" />
              <input name="max" type="number" min="0" inputMode="numeric" aria-label="Highest price" placeholder="To" defaultValue={get("max")} className="field min-w-0 !py-2" />
              <button type="submit" className={chip(false)}>
                Go
              </button>
            </div>
          </fieldset>
        </form>
        <label className="flex min-h-10 items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-accent" checked={get("available") === "1"} onChange={(e) => set({ available: e.target.checked ? "1" : "" })} />
          Hide pieces on hold
        </label>
        {active > 0 && (
          <button type="button" className="min-h-10 self-start text-sm underline underline-offset-4" onClick={() => set(Object.fromEntries(keys.map((k) => [k, ""])))}>
            Clear all filters
          </button>
        )}
      </div>

      <div aria-busy={pending} className={clsx("transition-opacity", pending && "opacity-50")}>
        {children}
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
