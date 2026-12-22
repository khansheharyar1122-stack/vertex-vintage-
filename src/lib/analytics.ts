"use client";

import type { CartLine } from "@/types";

const match = (value: string | undefined, pattern: RegExp) =>
  value && pattern.test(value) ? value : null;

// Each tool stays off until its id is set. Ids are checked because they are
// written into script tags.
export const GA_ID = match(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]+$/);
export const META_PIXEL_ID = match(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d+$/);
export const TIKTOK_PIXEL_ID = match(process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID, /^[A-Z0-9]+$/i);

export const hasTrackers = Boolean(GA_ID || META_PIXEL_ID || TIKTOK_PIXEL_ID);

export interface Consent {
  analytics: boolean;
  marketing: boolean;
}

const KEY = "vertex-consent";
export const CONSENT_EVENT = "vertex:consent";

export function readConsent(): Consent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return saved && { analytics: saved.analytics === true, marketing: saved.marketing === true };
  } catch {
    return null;
  }
}

export function saveConsent(consent: Consent) {
  const before = readConsent();
  localStorage.setItem(KEY, JSON.stringify({ ...consent, at: new Date().toISOString() }));
  const withdrawn =
    (before?.analytics && !consent.analytics) || (before?.marketing && !consent.marketing);
  if (withdrawn) {
    // Clear what the trackers left, then reload so their scripts are gone too.
    const domain = location.hostname.replace(/^www\./, "");
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (/^(_ga|_gid|_fb|_tt|ttcsid)/.test(name))
        for (const d of ["", `;domain=${domain}`, `;domain=.${domain}`])
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/${d}`;
    }
    location.reload();
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

type Tracker = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Tracker;
    fbq?: Tracker;
    ttq?: { track: Tracker; page: Tracker };
  }
}

const NAMES = {
  view_item: { meta: "ViewContent", tiktok: "ViewContent" },
  add_to_cart: { meta: "AddToCart", tiktok: "AddToCart" },
  begin_checkout: { meta: "InitiateCheckout", tiktok: "InitiateCheckout" },
  purchase: { meta: "Purchase", tiktok: "CompletePayment" },
} as const;

/** Sends a shop event to whichever tools the visitor has agreed to. The
 * globals only exist once consent has loaded them. */
export function track(
  event: keyof typeof NAMES,
  items: Pick<CartLine, "sku" | "title" | "pricePence">[],
  extra: { totalPence?: number; orderNumber?: string } = {}
) {
  if (typeof window === "undefined") return;
  const pence = extra.totalPence ?? items.reduce((sum, i) => sum + i.pricePence, 0);
  const value = pence / 100;
  const ids = items.map((i) => i.sku);
  window.gtag?.("event", event, {
    currency: "GBP",
    value,
    ...(extra.orderNumber ? { transaction_id: extra.orderNumber } : {}),
    items: items.map((i) => ({ item_id: i.sku, item_name: i.title, price: i.pricePence / 100, quantity: 1 })),
  });
  window.fbq?.(
    "track",
    NAMES[event].meta,
    { currency: "GBP", value, content_type: "product", content_ids: ids },
    extra.orderNumber ? { eventID: extra.orderNumber } : undefined
  );
  window.ttq?.track(NAMES[event].tiktok, {
    currency: "GBP",
    value,
    contents: items.map((i) => ({ content_id: i.sku, content_type: "product", content_name: i.title, quantity: 1, price: i.pricePence / 100 })),
  });
}
