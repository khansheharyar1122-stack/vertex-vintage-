"use client";

import Link from "next/link";
import { useId } from "react";
import clsx from "clsx";
import { Badge, type BadgeTone } from "@/components/Badge";
import { Notice } from "@/components/Notice";
import { ORDER_LABELS } from "@/lib/order-labels";
import type { OrderStatus, StockStatus } from "@/types";

export function PageHead({ title, back, children }: { title: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-1 inline-block py-2 text-sm underline underline-offset-4">
          Back to {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="headline text-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Loading({ error, reload }: { error: string | null; reload?: () => void }) {
  if (!error) return <p role="status">Loading…</p>;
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

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={clsx("border border-outline-variant bg-surface-container-lowest p-4 sm:p-5", className)}>
      {title && <h2 className="mb-4 font-display text-lg font-bold">{title}</h2>}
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
