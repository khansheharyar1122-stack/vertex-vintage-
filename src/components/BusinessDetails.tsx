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
    <dl className="mb-4 grid max-w-xl grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-[clamp(0.75rem,5vw,2rem)] gap-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-on-surface-variant">{k}</dt>
          <dd className="whitespace-pre-line [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "at hello@…", or "through our contact page" until an email is set. */
export function ContactEmail({ s, email = "at", page = "through" }: { s: StoreSettings; email?: string; page?: string }) {
  return s.contactEmail ? (
    <>
      {email} <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>
    </>
  ) : (
    <>
      {page} <a href="/contact">our contact page</a>
    </>
  );
}
