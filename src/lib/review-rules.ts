import type { PublicReview } from "@/types";

/** The only grounds for keeping a review off the shop. A low score isn't one. */
export const HIDE_REASONS = [
  "Abusive or offensive",
  "Shares personal details",
  "Not about an order from us",
  "Advertising or spam",
  "The customer asked us to remove it",
] as const;

/** Counts every review on show, good and bad alike. */
export function summarise(reviews: Pick<PublicReview, "rating">[]) {
  const count = reviews.length;
  return { count, average: count ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / count) * 10) / 10 : 0 };
}
