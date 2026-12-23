"use client";

import Link from "next/link";
import { useId } from "react";
import clsx from "clsx";
import { Badge, type BadgeTone } from "@/components/Badge";
import { Notice } from "@/components/Notice";
import { Icon, type IconName } from "@/components/Icon";
import { ORDER_LABELS } from "@/lib/order-labels";
import type { OrderStatus, StockStatus } from "@/types";

export function PageHead({ title, note, back, children }: { title: string; note?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="-mt-2 mb-1 inline-flex min-h-10 items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface">
          <Icon name="arrow_back" size={18} /> Back to {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="headline text-3xl lg:text-4xl">{title}</h1>
          {note && <p className="mt-2 max-w-xl text-on-surface-variant">{note}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Loading({ error, reload }: { error: string | null; reload?: () => void }) {
  if (!error)
    return (
      <div role="status" className="grid animate-pulse gap-4">
        <span className="sr-only">Loading</span>
        <div className="h-28 rounded bg-surface-container" />
        <div className="h-64 rounded bg-surface-container" />
      </div>
    );
  return (
    <Notice tone="error">
      {error}{" "}
      {reload && (
        <button type="button" onClick={reload} className="ml-2 font-semibold underline underline-offset-4">
          Try again
        </button>
      )}
    </Notice>
  );
}

export function Panel({ id, title, note, action, children, className }: { id?: string; title?: string; note?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={clsx("scroll-mt-6 rounded border border-outline-variant bg-surface-container-lowest p-4 sm:p-6", className)}>
      {title && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            {note && <p className="mt-1 max-w-xl text-sm text-on-surface-variant">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const orderTone: Record<OrderStatus, BadgeTone> = {
  pending_payment: "muted",
  confirmed: "accent",
  packing: "accent",
  dispatched: "ink",
  delivered: "muted",
  returned: "error",
  cancelled: "error",
  expired: "muted",
};
export const OrderBadge = ({ status }: { status: OrderStatus }) => <Badge tone={orderTone[status]}>{ORDER_LABELS[status]}</Badge>;

export const STOCK_LABELS: Record<StockStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  dispatched: "Dispatched",
  delivered: "Delivered",
};
export const StockBadge = ({ status }: { status: StockStatus }) => (
  <Badge tone={status === "available" ? "accent" : status === "reserved" ? "muted" : "ink"}>{STOCK_LABELS[status]}</Badge>
);

export function Select({
  label,
  options,
  hint,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select id={id} className="field min-h-[50px]" {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <p className="mt-1.5 text-sm text-on-surface-variant">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, hint, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <textarea id={id} className="field" rows={4} {...props} />
      {hint && <p className="mt-1.5 text-sm text-on-surface-variant">{hint}</p>}
    </div>
  );
}

export function Check({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="h-5 w-5 flex-shrink-0 accent-accent" {...props} />
      {label}
    </label>
  );
}

/** Filters across the top of a list, each with how many it holds. */
export function Tabs({ label, tabs, value, onChange }: { label: string; tabs: { value: string; label: string; count?: number }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-outline-variant px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={value === t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "-mb-px flex min-h-11 flex-shrink-0 items-center gap-2 border-b-2 px-3 text-[15px] focus-visible:-outline-offset-2",
            value === t.value ? "border-on-surface font-semibold" : "border-transparent text-on-surface-variant hover:text-on-surface"
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={clsx("rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", value === t.value ? "bg-ink text-bone" : "bg-surface-container text-on-surface")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className="relative mb-4 max-w-xl">
      <Icon name="search" size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
      <input type="search" aria-label={label} className="field !pl-11" {...props} />
    </div>
  );
}

/** A list with nothing in it, and what to do about that. */
export function Blank({ icon, title, children, action }: { icon: IconName; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded border border-dashed border-outline bg-surface-container-lowest px-6 py-14 text-center">
      <Icon name={icon} size={36} className="text-accent" />
      <p className="mt-4 font-display text-xl font-semibold">{title}</p>
      {children && <div className="mt-2 max-w-md text-on-surface-variant">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
