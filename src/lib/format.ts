const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export function formatGBP(pence: number): string {
  return gbp.format(pence / 100).replace(/\.00$/, "");
}

/** "25", "25.5" or "£25.50" to pence. Null when it isn't a valid amount. */
export function parsePounds(input: string): number | null {
  const s = input.trim().replace(/^£/, "").replace(/,/g, "");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const [pounds, pence = ""] = s.split(".");
  return Number(pounds) * 100 + Number(pence.padEnd(2, "0"));
}

export function penceToInput(pence: number | null | undefined): string {
  return pence == null ? "" : (pence / 100).toFixed(2);
}

export function formatDate(iso: string, withTime = false): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 70)
    .replace(/-$/, "");
}
