/** Brand constants shared by metadata, feeds, emails and structured data. */
export const SITE_NAME = "Vertex Vintage";
export const TAGLINE = "Curated Vintage. Individual Style.";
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
