const match = (value: string | undefined, pattern: RegExp) =>
  value && pattern.test(value) ? value : null;

// Each tool stays off until its id is set. Ids are checked because they are
// written into script tags.
export const GA_ID = match(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]+$/);
export const META_PIXEL_ID = match(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d+$/);
export const TIKTOK_PIXEL_ID = match(process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID, /^[A-Z0-9]+$/i);

export const hasTrackers = Boolean(GA_ID || META_PIXEL_ID || TIKTOK_PIXEL_ID);
