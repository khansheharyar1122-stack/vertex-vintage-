import type { StoreSettings } from "@/types";

/** Who the customer is dealing with. Shows only what the owner has entered. */
export function BusinessDetails({ s }: { s: StoreSettings }) {
  const rows = [
    ["Business name", s.legalName],
    ["Address", s.legalAddress],
    ["Company number", s.companyNumber],
    ["VAT number", s.vatNumber],
    ["Email", s.contactEmail],
    ["Phone", s.contactPhone],
  ].filter(([, v]) => v);
  if (!rows.length) return <p>Our business details will be published here before the shop opens.</p>;
  return (
    <dl className="mb-4 grid max-w-xl grid-cols-[auto_1fr] gap-x-8 gap-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-on-surface-variant">{k}</dt>
          <dd className="whitespace-pre-line break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ContactEmail({ s }: { s: StoreSettings }) {
  return s.contactEmail ? <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a> : <a href="/contact">our contact page</a>;
}
