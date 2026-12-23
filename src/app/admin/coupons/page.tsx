"use client";

import { useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Blank, Check, Loading, PageHead, Panel, Select } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { deleteCoupon, listCoupons, saveCoupon } from "@/lib/actions/admin";
import { formatDate, formatGBP, parsePounds, penceToInput } from "@/lib/format";
import type { Coupon } from "@/types";

const BLANK = { code: "", type: "percentage" as Coupon["type"], value: "", min: "", expires: "", limit: "", active: true };

const toForm = (c: Coupon): typeof BLANK => ({
  code: c.code,
  type: c.type,
  value: c.type === "fixed" ? penceToInput(c.value) : String(c.value),
  min: c.minOrderPence ? penceToInput(c.minOrderPence) : "",
  expires: c.expiresAt?.slice(0, 10) ?? "",
  limit: c.usageLimit ? String(c.usageLimit) : "",
  active: c.active,
});

export default function CouponsPage() {
  const call = useAdmin();
  const { data, error, reload } = useAdminData(listCoupons);
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const value = form.type === "fixed" ? parsePounds(form.value) : Number(form.value);
    const min = form.min.trim() ? parsePounds(form.min) : 0;
    if (!value || min === null) return setMessage("Enter the discount and minimum spend as numbers.");
    const code = form.code.trim().toUpperCase();
    if (isNew && data?.some((c) => c.code === code)) return setMessage("That code already exists. Edit it below instead.");
    const r = await call(saveCoupon, {
      code,
      type: form.type,
      value,
      minOrderPence: min,
      expiresAt: form.expires ? `${form.expires}T23:59:59.000Z` : null,
      usageLimit: form.limit ? Number(form.limit) : null,
      active: form.active,
    });
    if (!r.ok) return setMessage(r.error);
    setForm(null);
    setMessage(null);
    reload();
  }

  const set = (patch: Partial<typeof BLANK>) => setForm((f) => f && { ...f, ...patch });

  return (
    <>
      <PageHead title="Promo codes" back={{ href: "/admin/settings", label: "settings" }}>
        <Button onClick={() => { setIsNew(true); setForm(BLANK); setMessage(null); }}>Add a code</Button>
      </PageHead>
      {form && (
        <Panel className="mb-6">
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" autoCapitalize="characters" value={form.code} readOnly={!isNew} onChange={(e) => set({ code: e.target.value })} />
            <Select label="Type" value={form.type} onChange={(e) => set({ type: e.target.value as Coupon["type"] })} options={[{ value: "percentage", label: "Percent off" }, { value: "fixed", label: "Pounds off" }]} />
            <Field label={form.type === "fixed" ? "Discount (£)" : "Discount (%)"} inputMode="decimal" value={form.value} onChange={(e) => set({ value: e.target.value })} />
            <Field label="Minimum spend (£)" inputMode="decimal" hint="Leave blank for none." value={form.min} onChange={(e) => set({ min: e.target.value })} />
            <Field label="Last day" type="date" hint="Leave blank for no end date." value={form.expires} onChange={(e) => set({ expires: e.target.value })} />
            <Field label="Number of uses" type="number" min={1} hint="Leave blank for no limit." value={form.limit} onChange={(e) => set({ limit: e.target.value })} />
            <Check label="Active" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            {message && <Notice tone="error" className="sm:col-span-2">{message}</Notice>}
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit">Save code</Button>
              <Button variant="secondary" onClick={() => setForm(null)}>
                Cancel
              </Button>
              {!isNew && (
                <Button variant="danger" onClick={async () => {
                  if (!window.confirm(`Delete ${form.code}?`)) return;
                  const r = await call(deleteCoupon, form.code);
                  if (!r.ok) return setMessage(r.error);
                  setForm(null);
                  reload();
                }}>
                  Delete
                </Button>
              )}
            </div>
          </form>
        </Panel>
      )}
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : !data.length ? (
        <Blank icon="ticket" title="No promo codes yet">
          Give customers a code for money off at checkout. You choose the amount and when it ends.
        </Blank>
      ) : (
        <ul className="divide-y divide-outline-variant rounded border border-outline-variant bg-surface-container-lowest">
          {data.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <span>
                <span className="font-semibold">{c.code}</span>
                {!c.active && <span className="text-on-surface-variant"> (off)</span>}
                <span className="block text-sm text-on-surface-variant">
                  {c.type === "fixed" ? formatGBP(c.value) : `${c.value}%`} off
                  {c.minOrderPence > 0 && `, over ${formatGBP(c.minOrderPence)}`}. Used {c.timesUsed}
                  {c.usageLimit ? ` of ${c.usageLimit}` : ""}
                  {c.expiresAt && `. Ends ${formatDate(c.expiresAt)}`}
                </span>
              </span>
              <Button size="sm" variant="secondary" aria-label={`Edit ${c.code}`} onClick={() => { setIsNew(false); setForm(toForm(c)); setMessage(null); }}>
                Edit
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
