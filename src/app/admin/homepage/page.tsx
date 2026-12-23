"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Check, Loading, PageHead, Panel, Select, TextArea } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { HomeView } from "@/components/home/HomeView";
import { Icon, type IconName } from "@/components/Icon";
import { Notice } from "@/components/Notice";
import { readHome, saveHome, type HomeEditor } from "@/lib/actions/admin";
import { parsePounds, penceToInput } from "@/lib/format";
import { brandsIn, DEFAULT_HOME, homeOf, newSection, piecesFor, spotlightPiece, stillOn } from "@/lib/home";
import type { HomeConfig, HomeSection, PieceSource, SectionType } from "@/types";
import { LinkPicker, PiecePicker } from "./pickers";

const KINDS: Record<SectionType, { name: string; about: string }> = {
  offer: { name: "Offer", about: "A big banner for a sale, a promo code or any news." },
  pieces: { name: "Row of pieces", about: "New, reduced, under a price, one category, or ones you pick." },
  spotlight: { name: "One piece, up close", about: "A large photo with its measurements and flaws." },
  story: { name: "Photo and words", about: "Your own photo, headline and text." },
  types: { name: "Shop by type", about: "A tile for each category." },
  brands: { name: "Shop by label", about: "The brands you have in stock, with how many of each." },
  reviews: { name: "Customer reviews", about: "The latest three and your average score." },
  facts: { name: "Good to know", about: "One of each, measured flat, delivery and returns." },
  fit: { name: "How to check the fit", about: "Why measurements matter more than the label." },
  grades: { name: "Condition grades", about: "What Excellent, Very Good and Good mean." },
};
const ADDABLE: SectionType[] = ["offer", "pieces", "spotlight", "story"];

const SOURCES: Record<PieceSource, string> = {
  new: "Newest first",
  featured: "Featured pieces",
  sale: "Reduced pieces",
  category: "One category",
  under: "Under a price",
  picked: "Ones I pick",
};

/** Why a section that's switched on still won't be on the shop. */
function missing(s: HomeSection, d: HomeEditor): string | null {
  if (!stillOn(s.endsOn)) return "Ended";
  if (s.type === "offer" && !s.title) return "Needs a headline";
  if (s.code && !d.codes.includes(s.code)) return "Promo code isn’t working";
  if (s.type === "story" && !s.title) return "Needs a headline";
  if (s.type === "pieces" && !piecesFor(s, d.products).length && !(s.source === "new" && !d.products.length)) return "No pieces to show yet";
  if (s.type === "spotlight" && !spotlightPiece(s, d.products)) return "No piece to show yet";
  if (s.type === "brands" && brandsIn(d.products).length < 3) return "Needs 3 brands in stock";
  if (s.type === "reviews" && !d.reviews.length) return "No reviews yet";
  return null;
}

export default function HomepagePage() {
  const { data, error, reload } = useAdminData(readHome);
  if (!data) return <Loading error={error} reload={reload} />;
  return <Editor data={data} />;
}

function Editor({ data }: { data: HomeEditor }) {
  const call = useAdmin();
  const [home, setHome] = useState<HomeConfig>(() => homeOf(data.settings));
  const [bar, setBar] = useState({ text: data.settings.announcement, href: data.settings.announcementHref });
  const [photo, setPhoto] = useState(data.settings.heroImage);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const touch = () => {
    setDirty(true);
    setMessage(null);
  };
  const set = (patch: Partial<HomeConfig>) => {
    touch();
    setHome((h) => ({ ...h, ...patch }));
  };
  const setSections = (update: (now: HomeSection[]) => HomeSection[]) => {
    touch();
    setHome((h) => ({ ...h, sections: update(h.sections) }));
  };
  const edit = (id: string, patch: Partial<HomeSection>) => setSections((now) => now.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (i: number, by: number) =>
    setSections((now) => {
      const next = [...now];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  function add(type: SectionType) {
    const s = newSection(type, crypto.randomUUID(), type === "pieces" ? { title: "Picked by us", source: "featured", layout: "row" } : {});
    // Offers matter most, so a new one starts at the top.
    setSections((now) => (type === "offer" ? [s, ...now] : [...now, s]));
    setOpen(s.id);
    setTimeout(() => document.getElementById(`s-${s.id}`)?.scrollIntoView({ block: "center" }), 50);
  }

  async function save() {
    setBusy(true);
    const r = await call(saveHome, { announcement: bar.text, announcementHref: bar.href, heroImage: photo, home });
    setBusy(false);
    if (!r.ok) return setMessage({ tone: "error", text: r.error });
    setDirty(false);
    setMessage({ tone: "success", text: "Saved. Your homepage is live." });
  }

  // A type that can only appear once comes back through the same menu if removed.
  const gone = (Object.keys(KINDS) as SectionType[]).filter((t) => !ADDABLE.includes(t) && !home.sections.some((s) => s.type === t));

  return (
    <>
      <PageHead title="Homepage" note="Choose what goes where. Nothing changes on the shop until you save.">
        <Button
          variant="secondary"
          onClick={() => {
            setPreviewing(true);
            preview.current?.showModal();
          }}
        >
          <Icon name="visibility" size={18} /> Preview
        </Button>
      </PageHead>

      <div className="grid grid-cols-1 gap-5">
        <Panel title="Top of the page" note="The first thing people see.">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_220px] lg:gap-8">
            <div className="grid min-w-0 grid-cols-1 content-start gap-4">
              <Field label="Headline" maxLength={80} value={home.title} onChange={(e) => set({ title: e.target.value })} />
              <TextArea label="Text" rows={3} maxLength={300} value={home.text} onChange={(e) => set({ text: e.target.value })} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Button" maxLength={30} value={home.button} onChange={(e) => set({ button: e.target.value })} />
                <LinkPicker label="Button goes to" value={home.href} categories={data.categories} onChange={(href) => set({ href })} />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Main photo</p>
              <div className="[&_ul]:!grid-cols-1 max-lg:max-w-[220px]">
                <PhotoPicker max={1} folder="site" images={photo ? [photo] : []} onBusy={setBusy} onChange={(update) => { touch(); setPhoto((now) => update(now ? [now] : [])[0] ?? null); }} />
              </div>
            </div>
          </div>
          <p className="mt-4 text-sm text-on-surface-variant">
            {photo ? "Your photo fills the screen. Remove it to show the clothes rail." : "Without a photo, your pieces hang on a clothes rail across the page."}
          </p>
          {!photo && (
            <div className="mt-5 border-t border-outline-variant pt-5">
              <PiecePicker label="Pieces on the rail" hint="Leave empty to use your featured pieces, then the newest." ids={home.productIds} max={12} products={data.products} onChange={(productIds) => set({ productIds })} />
            </div>
          )}
        </Panel>

        <Panel title="Strip above the menu" note="One line, shown on every page. Good for free delivery or a short offer. Leave it blank to hide it.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Text" maxLength={140} value={bar.text} onChange={(e) => { touch(); setBar({ ...bar, text: e.target.value }); }} />
            <LinkPicker label="Goes to" value={bar.href} categories={data.categories} onChange={(href) => { touch(); setBar((b) => ({ ...b, href })); }} />
          </div>
          <div className="mt-3">
            <Check label="Show “Sale” in the menu" checked={home.saleInMenu} onChange={(e) => set({ saleInMenu: e.target.checked })} />
          </div>
        </Panel>

        <section aria-labelledby="sections">
          <h2 id="sections" className="font-display text-xl font-semibold">
            Sections, top to bottom
          </h2>
          <p className="mb-4 mt-1 text-on-surface-variant">Use the arrows to move one. Untick it to hide it.</p>
          <ol className="grid grid-cols-1 gap-2">
            {home.sections.map((s, i) => {
              const k = KINDS[s.type];
              const why = missing(s, data);
              const expanded = open === s.id;
              return (
                <li key={s.id} id={`s-${s.id}`} className={clsx("rounded border bg-surface-container-lowest", expanded ? "border-on-surface" : "border-outline-variant")}>
                  <div className="flex items-center gap-1 pl-3 pr-1 sm:pl-4 sm:pr-2">
                    <input type="checkbox" className="h-5 w-5 flex-shrink-0 accent-accent" aria-label={`Show ${s.title || k.name}`} checked={s.on} onChange={(e) => edit(s.id, { on: e.target.checked })} />
                    <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : s.id)} className={clsx("min-h-16 min-w-0 flex-1 px-3 py-2.5 text-left", !s.on && "text-on-surface-variant")}>
                      <span className="block truncate font-semibold">{s.title || k.name}</span>
                      <span className="block text-sm text-on-surface-variant">
                        {s.title && s.title !== k.name ? k.name : k.about.replace(/\.$/, "")}
                        {!s.on ? ", hidden" : why && <span className="font-semibold text-error">. {why}</span>}
                      </span>
                    </button>
                    <Move label={`Move ${s.title || k.name} up`} icon="up" disabled={i === 0} onClick={() => move(i, -1)} />
                    <Move label={`Move ${s.title || k.name} down`} icon="expand" disabled={i === home.sections.length - 1} onClick={() => move(i, 1)} />
                  </div>
                  {expanded && (
                    <div className="border-t border-outline-variant p-4 sm:p-5">
                      <p className="mb-5 text-sm text-on-surface-variant">{k.about}</p>
                      <Fields s={s} data={data} edit={(patch) => edit(s.id, patch)} onBusy={setBusy} />
                      <Button
                        variant="danger"
                        size="sm"
                        className="mt-6"
                        onClick={() => window.confirm(`Remove “${s.title || k.name}” from the homepage?`) && setSections((now) => now.filter((x) => x.id !== s.id))}
                      >
                        Remove this section
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <Panel title="Add a section">
          <ul className="grid gap-3 sm:grid-cols-2">
            {[...ADDABLE, ...gone].map((t) => (
              <li key={t}>
                <button type="button" onClick={() => add(t)} className="flex h-full w-full items-start gap-3 border border-outline-variant p-4 text-left hover:border-on-surface">
                  <Icon name="add" size={20} className="mt-0.5" />
                  <span>
                    <span className="block font-semibold">{KINDS[t].name}</span>
                    <span className="mt-0.5 block text-sm text-on-surface-variant">{KINDS[t].about}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-4 min-h-11 text-sm underline underline-offset-4"
            onClick={() => {
              if (!window.confirm("Put the homepage back to how it started? Your changes to it will go.")) return;
              setHome(DEFAULT_HOME);
              setOpen(null);
              touch();
            }}
          >
            Start again from the original homepage
          </button>
        </Panel>
      </div>

      <div className="sticky bottom-16 z-30 -mx-4 mt-5 border-t border-on-surface bg-background px-4 py-3 lg:bottom-0 lg:mx-0 lg:px-0">
        {message && (
          <Notice tone={message.tone} className="mb-3">
            {message.text}
          </Notice>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={busy}>
            {busy ? "One moment…" : "Save homepage"}
          </Button>
          <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">
            See the live page <Icon name="external" size={16} />
          </a>
        </div>
      </div>

      <dialog ref={preview} onClose={() => setPreviewing(false)} aria-label="Homepage preview" className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-background p-0">
        <div className="sticky top-0 z-50 flex items-center justify-between gap-4 bg-accent px-4 py-2 text-on-accent">
          <p>Preview. {dirty ? "Not saved yet." : "Same as the live page."}</p>
          <button type="button" onClick={() => preview.current?.close()} className="flex min-h-11 items-center gap-2 font-semibold">
            Close <Icon name="close" size={20} />
          </button>
        </div>
        {previewing && (
          <div inert>
            <HomeView settings={{ heroImage: photo, home: { ...home, sections: home.sections.filter((s) => !s.code || data.codes.includes(s.code)) } }} products={data.products} categories={data.categories} reviews={data.reviews} />
          </div>
        )}
      </dialog>
    </>
  );
}

const Move = ({ label, icon, ...props }: { label: string; icon: IconName } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" aria-label={label} className="flex h-11 w-10 flex-shrink-0 items-center justify-center disabled:opacity-25" {...props}>
    <Icon name={icon} size={20} />
  </button>
);

const TONES = [
  { value: "light", label: "Off-white" },
  { value: "dark", label: "Black" },
  { value: "olive", label: "Olive" },
];

function Fields({ s, data, edit, onBusy }: { s: HomeSection; data: HomeEditor; edit: (patch: Partial<HomeSection>) => void; onBusy: (b: boolean) => void }) {
  const [price, setPrice] = useState(penceToInput(s.maxPence));
  const has = (...t: SectionType[]) => t.includes(s.type);
  if (s.type === "facts") return <p>The words here come from your delivery and returns pages, so there’s nothing to fill in.</p>;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label={has("spotlight") ? "Small line above the name" : "Headline"} maxLength={100} placeholder={has("offer") ? "20% off all jackets" : undefined} value={s.title} onChange={(e) => edit({ title: e.target.value })} />
      </div>
      {has("offer", "pieces", "types", "brands", "fit", "story", "spotlight") && (
        <div className="sm:col-span-2">
          <TextArea label="Text" hint={has("spotlight") ? "Leave blank to use the piece’s own description." : undefined} rows={3} maxLength={600} value={s.text} onChange={(e) => edit({ text: e.target.value })} />
        </div>
      )}

      {has("pieces") && (
        <>
          <Select label="Which pieces" value={s.source} onChange={(e) => edit({ source: e.target.value as PieceSource })} options={Object.entries(SOURCES).map(([value, label]) => ({ value, label }))} hint={s.source === "featured" ? "Tick “Feature on the homepage” on a product." : s.source === "sale" ? "Lower a product’s price and tick to show the old one." : undefined} />
          {s.source === "category" && (
            <Select label="Category" value={s.category} onChange={(e) => edit({ category: e.target.value })} options={[{ value: "", label: "Choose one" }, ...data.categories.filter((c) => c.active).map((c) => ({ value: c.slug, label: c.title }))]} />
          )}
          {s.source === "under" && (
            <Field label="Up to (£)" inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value); edit({ maxPence: parsePounds(e.target.value) }); }} />
          )}
          <Select
            label="Layout"
            value={s.layout}
            onChange={(e) => edit({ layout: e.target.value as HomeSection["layout"] })}
            options={[
              { value: "lead", label: "First piece large" },
              { value: "grid", label: "Even grid" },
              { value: "row", label: "One row that slides" },
            ]}
            hint={s.layout === "lead" ? "Needs 5 pieces or more. Until then it’s an even grid." : undefined}
          />
          <Select label="Show at most" value={String(s.limit)} onChange={(e) => edit({ limit: Number(e.target.value) })} options={[4, 5, 8, 9, 12, 13, 16].map((n) => ({ value: String(n), label: `${n} pieces` }))} />
          {s.source === "picked" && (
            <div className="sm:col-span-2">
              <PiecePicker label="Pieces" hint="Shown in the order you tick them. A sold piece drops out by itself." ids={s.productIds} max={24} products={data.products} onChange={(productIds) => edit({ productIds })} />
            </div>
          )}
        </>
      )}
      {has("spotlight") && (
        <div className="sm:col-span-2">
          <PiecePicker label="Piece" hint="Leave empty and we’ll use a featured one." ids={s.productIds} max={1} products={data.products} onChange={(productIds) => edit({ productIds })} />
        </div>
      )}

      {has("offer", "story") && (
        <>
          <Field label="Button" maxLength={30} hint="Leave blank for none." value={s.button} onChange={(e) => edit({ button: e.target.value })} />
          <LinkPicker label="Button goes to" value={s.href} categories={data.categories} onChange={(href) => edit({ href })} />
        </>
      )}
      {has("offer") && (
        <>
          <Select
            label="Promo code"
            value={s.code}
            onChange={(e) => edit({ code: e.target.value })}
            hint="When the code stops working, the offer comes down by itself."
            options={[{ value: "", label: "None" }, ...Array.from(new Set([...data.codes, ...(s.code ? [s.code] : [])])).map((c) => ({ value: c, label: c }))]}
          />
          <Field label="Last day" type="date" hint="It comes down after this day. Leave blank for no end." value={s.endsOn} onChange={(e) => edit({ endsOn: e.target.value })} />
        </>
      )}
      {!has("reviews", "grades") && (
        <Select label="Background" value={s.tone} onChange={(e) => edit({ tone: e.target.value as HomeSection["tone"] })} options={TONES} />
      )}
      {has("offer", "story") && (
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">Photo</p>
          <PhotoPicker max={1} folder="site" images={s.image ? [s.image] : []} onBusy={onBusy} onChange={(update) => edit({ image: update(s.image ? [s.image] : [])[0] ?? null })} />
        </div>
      )}
    </div>
  );
}
