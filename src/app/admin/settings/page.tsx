"use client";

import { useEffect, useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Check, Loading, PageHead, Panel, TextArea } from "@/components/admin/ui";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { readSettings, saveSettings } from "@/lib/actions/admin";
import { parsePounds, penceToInput } from "@/lib/format";
import type { StoreSettings } from "@/types";

interface MethodForm {
  id: string;
  name: string;
  estimate: string;
  price: string;
  active: boolean;
}

const SECTIONS = [
  ["business", "Business details"],
  ["contact", "Contact"],
  ["delivery", "Delivery options"],
  ["cash", "Cash on delivery"],
  ["homepage", "Homepage"],
];

export default function SettingsPage() {
  const { data, error, reload } = useAdminData(readSettings);
  // Remount when saved data reloads so the form always starts from it.
  if (!data) return <Loading error={error} reload={reload} />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const call = useAdmin();
  const [s, setS] = useState(initial);
  const [methods, setMethods] = useState<MethodForm[]>(initial.shippingMethods.map((m) => ({ ...m, price: penceToInput(m.pricePence) })));
  const [free, setFree] = useState(penceToInput(initial.freeShippingOverPence));
  const [codMax, setCodMax] = useState(penceToInput(initial.codMaxPence));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // The page loads its data first, so a link to one section has to be followed again.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  const touch = () => {
    setDirty(true);
    setMessage(null);
  };
  const text = (k: "announcement" | "contactEmail" | "contactPhone" | "instagram" | "tiktok" | "legalName" | "companyNumber" | "vatNumber") => ({
    value: s[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      touch();
      setS({ ...s, [k]: e.target.value });
    },
  });
  const editMethod = (id: string, patch: Partial<MethodForm>) => {
    touch();
    setMethods((now) => now.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const fail = (t: string) => setMessage({ tone: "error", text: t });
    const optional = (v: string) => (v.trim() ? parsePounds(v) : null);
    const freePence = optional(free);
    const codPence = optional(codMax);
    if ((free.trim() && freePence === null) || (codMax.trim() && codPence === null)) return fail("Enter amounts in pounds, like 50 or 3.95.");
    const shippingMethods = [];
    for (const { price, ...m } of methods) {
      const pricePence = parsePounds(price);
      if (pricePence === null) return fail(`Enter a price for ${m.name || "each delivery option"}. Use 0 for free.`);
      shippingMethods.push({ ...m, pricePence });
    }
    setBusy(true);
    const r = await call(saveSettings, { ...s, shippingMethods, freeShippingOverPence: freePence, codMaxPence: codPence });
    setBusy(false);
    if (!r.ok) return fail(r.error);
    setDirty(false);
    setMessage({ tone: "success", text: "Saved. The shop updates within a minute." });
  }

  return (
    <form onSubmit={save}>
      <PageHead title="Settings" note="What customers see about your shop, and how it takes orders.">
        <ButtonLink href="/admin/coupons" variant="secondary" className="lg:hidden">
          Promo codes
        </ButtonLink>
      </PageHead>
      <div className="lg:grid lg:grid-cols-[180px_1fr] lg:gap-10">
      <nav aria-label="Settings sections" className="hidden lg:block">
        <ul className="sticky top-10 border-l border-outline-variant">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="block py-2 pl-4 text-on-surface-variant hover:text-on-surface">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="grid min-w-0 gap-5">
        <Panel id="business" title="Business details" note="Shown on your contact, privacy and terms pages. UK law says an online shop must publish its name and address.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Registered or trading name" className="sm:col-span-2" {...text("legalName")} />
            <div className="sm:col-span-2">
              <TextArea label="Business address" rows={3} value={s.legalAddress} onChange={(e) => { touch(); setS({ ...s, legalAddress: e.target.value }); }} />
            </div>
            <Field label="Company number" hint="If you’re a limited company." {...text("companyNumber")} />
            <Field label="VAT number" hint="If you’re VAT registered." {...text("vatNumber")} />
          </div>
        </Panel>

        <Panel id="contact" title="Contact" note="How customers reach you.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" type="email" hint="Shown on the shop. New order alerts go here too." {...text("contactEmail")} />
            <Field label="Phone" type="tel" {...text("contactPhone")} />
            <Field label="Instagram link" type="url" placeholder="https://" {...text("instagram")} />
            <Field label="TikTok link" type="url" placeholder="https://" {...text("tiktok")} />
          </div>
        </Panel>

        <Panel id="delivery" title="Delivery options" note="What customers choose from at checkout. You need at least one.">
          <div className="grid gap-5">
            {methods.map((m) => (
              <fieldset key={m.id} className="grid gap-3 border-b border-outline-variant pb-5 sm:grid-cols-[1.3fr_1.3fr_.7fr]">
                <legend className="sr-only">{m.name || "New delivery option"}</legend>
                <Field label="Name" value={m.name} onChange={(e) => editMethod(m.id, { name: e.target.value })} />
                <Field label="Estimated time" value={m.estimate} onChange={(e) => editMethod(m.id, { estimate: e.target.value })} />
                <Field label="Price (£)" inputMode="decimal" value={m.price} onChange={(e) => editMethod(m.id, { price: e.target.value })} />
                <div className="flex items-center justify-between sm:col-span-3">
                  <Check label="Offer at checkout" checked={m.active} onChange={(e) => editMethod(m.id, { active: e.target.checked })} />
                  <button type="button" className="min-h-11 text-sm underline underline-offset-4" onClick={() => { touch(); setMethods((now) => now.filter((x) => x.id !== m.id)); }}>
                    Remove {m.name}
                  </button>
                </div>
              </fieldset>
            ))}
            <Button variant="secondary" className="justify-self-start" onClick={() => { touch(); setMethods((now) => [...now, { id: crypto.randomUUID(), name: "", estimate: "", price: "", active: true }]); }}>
              Add a delivery option
            </Button>
            <Field label="Free delivery over (£)" inputMode="decimal" hint="Leave blank to always charge." value={free} onChange={(e) => { touch(); setFree(e.target.value); }} />
          </div>
        </Panel>

        <Panel id="cash" title="Cash on delivery">
          <Check label="Let customers pay in cash on delivery" checked={s.codEnabled} onChange={(e) => { touch(); setS({ ...s, codEnabled: e.target.checked }); }} />
          <p className="mb-4 text-sm text-on-surface-variant">
            Check that your courier collects cash before you switch this on. Orders are confirmed with nothing paid, so someone can take pieces off sale without buying them. Each customer is limited to 2 pieces and one open order.
          </p>
          <Field label="Largest cash order (£)" inputMode="decimal" hint="Leave blank for no limit." value={codMax} onChange={(e) => { touch(); setCodMax(e.target.value); }} />
        </Panel>

        <Panel id="homepage" title="Homepage">
          <Field label="Announcement bar" hint="Leave blank to hide it." className="mb-5" {...text("announcement")} />
          <p className="mb-2 text-sm font-semibold">Main photo</p>
          <PhotoPicker max={1} folder="site" images={s.heroImage ? [s.heroImage] : []} onBusy={setBusy} onChange={(update) => { touch(); setS((now) => ({ ...now, heroImage: update(now.heroImage ? [now.heroImage] : [])[0] ?? null })); }} />
          <p className="mt-3 text-sm text-on-surface-variant">Without one, the homepage leads with your newest or featured piece.</p>
        </Panel>
      </div>
      </div>
      <div className="sticky bottom-16 z-30 -mx-4 mt-5 border-t border-on-surface bg-background px-4 py-3 lg:bottom-0 lg:mx-0 lg:px-0">
        {message && (
          <Notice tone={message.tone} className="mb-3">
            {message.text}
          </Notice>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "One moment…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
