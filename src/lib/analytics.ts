"use client";

import type { CartLine } from "@/types";
import { GA_ID } from "./tracker-ids";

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

/** Google Analytics loads a moment after the page, so events from before then wait for it. Without consent nothing is kept. */
function ga(...args: unknown[]) {
  if (window.gtag) return window.gtag(...args);
  if (!GA_ID || !readConsent()?.analytics) return;
  let tries = 0;
  const wait = setInterval(() => {
    if (window.gtag) window.gtag(...args);
    if (window.gtag || ++tries > 20) clearInterval(wait);
  }, 250);
}

/** Things only Google Analytics is told about: searches, lists seen, accounts and sign-ups. Never anything personal. */
export function trackOnly(event: "search" | "view_item_list" | "sign_up" | "generate_lead", params: Record<string, unknown> = {}) {
  if (typeof window !== "undefined") ga("event", event, params);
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
  ga("event", event, {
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
