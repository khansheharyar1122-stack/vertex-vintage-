"use client";

import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminShell";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Check, Loading, PageHead, Panel, Select, StockBadge, TextArea } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { GarmentFlat } from "@/components/GarmentFlat";
import { Icon } from "@/components/Icon";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { deleteProduct, getProduct, listCategories, saveProduct, setStock } from "@/lib/actions/admin";
import { CONDITION_GUIDE } from "@/lib/condition-guide";
import { formatDate, formatGBP, parsePounds, penceToInput } from "@/lib/format";
import { earlierPrice, recordPrice } from "@/lib/price-history";
import { effectiveStock } from "@/lib/stock";
import {
  AUDIENCES,
  CONDITIONS,
  MEASUREMENT_LABELS,
  type Audience,
  type Category,
  type Condition,
  type MeasurementKey,
  type Product,
  type ProductImage,
  type Publication,
} from "@/types";

const KEYS = Object.keys(MEASUREMENT_LABELS) as MeasurementKey[];
const BLANK = {
  title: "",
  description: "",
  brand: "",
  category: "",
  audience: "unisex" as Audience,
  sizeLabel: "",
  colour: "",
  condition: "Very Good" as Condition,
  price: "",
  showWas: false,
  flaws: "",
  featured: false,
  images: [] as ProductImage[],
  measurements: {} as Partial<Record<MeasurementKey, string>>,
};

const toForm = (p: Product): typeof BLANK => ({
  ...p,
  price: penceToInput(p.pricePence),
  showWas: p.wasPence != null,
  flaws: p.flaws.join("\n"),
  measurements: Object.fromEntries(Object.entries(p.measurements).map(([k, v]) => [k, String(v)])),
});

export default function ProductEditor() {
  const params = useParams<{ id: string }>();
  const isNew = params.id === "new";
  const router = useRouter();
  const call = useAdmin();
  const [id] = useState(() => (isNew ? crypto.randomUUID() : params.id));
  const [categories, setCategories] = useState<Category[]>([]);
  const [saved, setSaved] = useState<{ product: Product; orderId: string | null } | null>(null);
  const [form, setForm] = useState(BLANK);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    const [cats, prod] = await Promise.all([call(listCategories), isNew ? null : call(getProduct, id)]);
    if (!cats.ok) return setLoadError(cats.error);
    if (prod && !prod.ok) return setLoadError(prod.error);
    setCategories(cats.data);
    if (prod) {
      if (!prod.data) return setState("missing");
      setSaved(prod.data);
      setForm(toForm(prod.data.product));
    } else setForm((f) => ({ ...f, category: f.category || cats.data[0]?.slug }));
    setDirty(false);
    setState("ready");
  }, [call, id, isNew]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (state === "missing")
    return (
      <PageHead title="That product doesn’t exist" back={{ href: "/admin/products", label: "products" }} />
    );
  if (state === "loading") return <Loading error={loadError} reload={load} />;

  const set = (patch: Partial<typeof BLANK>) => {
    setDirty(true);
    setMessage(null);
    setForm((f) => ({ ...f, ...patch }));
  };
  const text = (k: "title" | "brand" | "sizeLabel" | "colour" | "price") => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: e.target.value }),
  });

  const publication = saved?.product.publication ?? "draft";

  async function save(to: Publication) {
    const fail = (t: string) => setMessage({ tone: "error", text: t });
    const pricePence = form.price.trim() ? parsePounds(form.price) : 0;
    if (pricePence === null) return fail("Enter the price in pounds, like 45 or 45.50.");
    const measurements: Partial<Record<MeasurementKey, number>> = {};
    for (const k of KEYS) {
      const raw = form.measurements[k]?.trim().replace(",", ".");
      if (!raw) continue;
      const n = Number(raw);
      if (!(n > 0)) return fail(`${MEASUREMENT_LABELS[k]} needs to be a number in centimetres.`);
      measurements[k] = n;
    }
    setBusy(true);
    const { price: _p, ...rest } = form;
    const r = await call(saveProduct, id, {
      title: rest.title,
      description: rest.description,
      brand: rest.brand,
      category: rest.category,
      audience: rest.audience,
      sizeLabel: rest.sizeLabel,
      colour: rest.colour,
      condition: rest.condition,
      featured: rest.featured,
      images: rest.images.map(({ url, path }) => ({ url, path })),
      measurements,
      flaws: form.flaws.split("\n").map((f) => f.trim()).filter(Boolean),
      pricePence,
      showWas: rest.showWas,
      publication: to,
    });
    setBusy(false);
    if (!r.ok) return fail(r.error);
    setDirty(false);
    if (isNew) return router.replace(`/admin/products/${id}`);
    await load();
    setMessage({ tone: "success", text: to === "published" ? "Saved. It’s live on the shop." : "Saved." });
  }

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, after: () => void) {
    setBusy(true);
    const r = await action();
    setBusy(false);
    if (r.ok) after();
    else setMessage({ tone: "error", text: r.error! });
  }

  // Only a price it was really published at can be offered as the old one.
  const typed = parsePounds(form.price);
  const was =
    saved && typed
      ? earlierPrice(recordPrice(saved.product, { pricePence: typed, publication: "published" }, new Date().toISOString()), typed)
      : null;

  const stock = saved ? effectiveStock(saved.product) : "available";

  return (
    <>
      <PageHead title={isNew ? "Add a product" : form.title || "Product"} back={{ href: "/admin/products", label: "products" }}>
        {saved && (
          <span className="flex items-center gap-2 text-sm">
            {saved.product.sku} <StockBadge status={stock} />
          </span>
        )}
      </PageHead>

      <form
        className="grid gap-5 lg:grid-cols-[1fr_270px]"
        onSubmit={(e) => {
          e.preventDefault();
          save(publication);
        }}
      >
        <div className="flex min-w-0 flex-col gap-5">
        <Panel title="Photos">
          <PhotoPicker images={form.images} folder={`products/${id}`} onBusy={setUploading} onChange={(update) => { setDirty(true); setForm((f) => ({ ...f, images: update(f.images) })); }} />
          <p className="mt-3 text-sm text-on-surface-variant">Upload your own photos of this exact piece, including every flaw.</p>
        </Panel>

        <Panel title="About it">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2" required {...text("title")} />
            <div className="sm:col-span-2">
              <TextArea label="Description" value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
            <Field label="Brand" hint="Leave blank if you can’t tell." {...text("brand")} />
            <Select label="Category" value={form.category} onChange={(e) => set({ category: e.target.value })} options={categories.map((c) => ({ value: c.slug, label: c.active ? c.title : `${c.title} (off)` }))} />
            <Field label="Label size" hint="Exactly as printed, or “No label”." {...text("sizeLabel")} />
            <Field label="Colour" {...text("colour")} />
            <Select label="For" value={form.audience} onChange={(e) => set({ audience: e.target.value as Audience })} options={AUDIENCES.map((a) => ({ value: a, label: { unisex: "Anyone (unisex)", men: "Men", women: "Women" }[a] }))} />
            <div>
              <Field label="Price (£)" inputMode="decimal" hint={saved && !was ? "Lower it to put this piece in the sale." : undefined} {...text("price")} />
              {was && (
                <div className="mt-2">
                  <Check label={`Show the old price, ${formatGBP(was.pence)}, crossed out`} checked={form.showWas} onChange={(e) => set({ showWas: e.target.checked })} />
                  <p className="text-sm text-on-surface-variant">
                    It was on sale at {formatGBP(was.pence)} from {formatDate(was.from)}
                    {was.to && ` to ${formatDate(was.to)}`}. Only show it if that was long enough to be a genuine price. Four weeks is a safe guide.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Panel>

        <Panel title="Condition">
          <div className="grid gap-4">
            <Select label="Grade" value={form.condition} onChange={(e) => set({ condition: e.target.value as Condition })} options={CONDITIONS.map((c) => ({ value: c, label: c }))} hint={CONDITION_GUIDE.find((c) => c.label === form.condition)?.meaning} />
            <TextArea label="Flaws" hint="One per line. Leave empty if there are none." value={form.flaws} onChange={(e) => set({ flaws: e.target.value })} />
          </div>
        </Panel>

        <Panel title="Measurements (cm)">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {KEYS.map((k) => (
              <Field key={k} label={MEASUREMENT_LABELS[k]} inputMode="decimal" value={form.measurements[k] ?? ""} onChange={(e) => set({ measurements: { ...form.measurements, [k]: e.target.value } })} />
            ))}
          </div>
          <p className="mt-3 text-sm text-on-surface-variant">Lay it flat. Fill in the ones that apply.</p>
        </Panel>

        <Panel>
          <Check label="Feature on the homepage" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />
        </Panel>
        </div>

        <aside aria-label="Preview" className="hidden lg:block">
          <div className="sticky top-10 grid gap-5">
            <Panel title="On the shop">
              <div className="flat relative flex aspect-[4/5] items-center justify-center bg-surface-container p-6">
                {form.images[0] ? (
                  <Image src={form.images[0].url} alt="" fill sizes="220px" className="object-cover" />
                ) : (
                  <GarmentFlat category={form.category} className="h-full w-full" />
                )}
              </div>
              <p className="mt-3 font-semibold leading-snug [overflow-wrap:anywhere]">{form.title || "Title"}</p>
              <p className="text-sm text-on-surface-variant">
                {form.sizeLabel || "Size"}, {form.condition}
              </p>
              <p className="mt-1 font-semibold">
                {was && form.showWas && <s className="mr-1.5 font-normal opacity-70">{formatGBP(was.pence)}</s>}
                {form.price ? `£${form.price.replace("£", "")}` : "Price"}
              </p>
            </Panel>
            <Panel title="Ready to publish?">
              <ul className="grid gap-2 text-sm">
                {[
                  ["A photo", form.images.length > 0],
                  ["A title", Boolean(form.title.trim())],
                  ["A description", Boolean(form.description.trim())],
                  ["The label size", Boolean(form.sizeLabel.trim())],
                  ["A price", (parsePounds(form.price) ?? 0) > 0],
                  ["A measurement", Object.values(form.measurements).some((m) => m?.trim())],
                ].map(([label, ok]) => (
                  <li key={String(label)} className="flex items-center gap-2.5">
                    <span className={ok ? "flex h-5 w-5 items-center justify-center rounded-full bg-accent text-on-accent" : "h-5 w-5 rounded-full border border-outline"}>
                      {ok && <Icon name="check" size={13} />}
                    </span>
                    {label}
                    <span className="sr-only">{ok ? ", done" : ", missing"}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </aside>

        <div className="sticky bottom-16 z-30 -mx-4 border-t border-on-surface bg-background px-4 py-3 lg:bottom-0 lg:col-span-2 lg:mx-0 lg:px-0">
          {message && (
            <Notice tone={message.tone} className="mb-3">
              {message.text}
            </Notice>
          )}
          <div className="flex flex-wrap gap-2">
            {publication !== "published" && (
              <Button disabled={busy || uploading} onClick={() => save("published")}>
                {busy ? "Saving…" : "Publish"}
              </Button>
            )}
            <Button type="submit" variant={publication === "published" ? "primary" : "secondary"} disabled={busy || uploading}>
              {uploading ? "Wait for photos…" : publication === "published" ? "Save changes" : publication === "archived" ? "Save" : "Save draft"}
            </Button>
            {publication === "published" && (
              <Button variant="secondary" disabled={busy || uploading} onClick={() => save("draft")}>
                Unpublish
              </Button>
            )}
          </div>
        </div>
      </form>

      {saved && (
        <Panel title="Stock" className="mt-6">
          {saved.orderId ? (
            <p>
              This piece belongs to an order.{" "}
              <Link href={`/admin/orders/${saved.orderId}`} className="text-link">
                Open the order
              </Link>
            </p>
          ) : (
            <div className="flex flex-col items-start gap-4">
              {stock === "available" ? (
                <Button variant="secondary" disabled={busy} onClick={() => run(() => call(setStock, id, "sold"), load)}>
                  Mark as sold elsewhere
                </Button>
              ) : (
                <Button variant="secondary" disabled={busy} onClick={() => run(() => call(setStock, id, "available"), load)}>
                  Put back on sale
                </Button>
              )}
              <div className="flex flex-wrap gap-2">
                {publication !== "archived" && (
                  <Button variant="secondary" disabled={busy || uploading} onClick={() => save("archived")}>
                    Archive
                  </Button>
                )}
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(`Delete ${saved.product.title} and its photos? This can’t be undone.`)) return;
                    run(() => call(deleteProduct, id), () => {
                      setDirty(false);
                      router.replace("/admin/products");
                    });
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
          {publication === "published" && (
            <Link href={`/products/${saved.product.slug}`} className="text-link mt-4 inline-block py-2">
              See it on the shop
            </Link>
          )}
        </Panel>
      )}
    </>
  );
}
