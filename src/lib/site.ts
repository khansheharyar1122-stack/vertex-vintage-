/** Brand constants shared by metadata, feeds, emails and structured data. */
export const SITE_NAME = "Vertex Vintage";
export const TAGLINE = "Curated Vintage. Individual Style.";
export const SITE_DESCRIPTION =
  "One-off vintage streetwear, delivered across the UK. Every piece is measured, graded and photographed, flaws included.";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

/** How long a piece counts as a new drop after it is published. */
export const NEW_DROP_DAYS = 30;

/** Unpaid holds last 40 minutes; Stripe sessions close at 31 so none outlives its hold. */
export const HOLD_MINUTES = 40;
export const STRIPE_SESSION_MINUTES = 31;

export const MAX_BAG_ITEMS = 20;

// Every piece is one of one, so an unpaid order takes real stock off sale.
// These cap how much of the shop one visitor can tie up without paying.
export const MAX_COD_ITEMS = 2;
export const COD_ORDERS_PER_DAY = 3;
export const MAX_HELD_ITEMS = 30;

/** False when a live site would send customers to localhost. */
export const isSiteUrlReady =
  process.env.NODE_ENV !== "production" ||
  (process.env.VERCEL ? /^https:\/\/(?!localhost|127\.)/ : /^(https:|http:\/\/(localhost|127\.))/).test(
    process.env.NEXT_PUBLIC_SITE_URL ?? ""
  );
