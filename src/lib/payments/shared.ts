import "server-only";

export interface ProviderPayment {
  ref: string;
  amountPence: number;
  currency: string;
}

/** What a provider says about a payment: taken, still being decided, or none. */
export type PaymentResult = ProviderPayment | "pending" | null;

/** The provider understood the request and said no, so nothing happened. */
export class ProviderRefusal extends Error {}

/** The deliberate switch between sandbox and real money. */
export const liveAllowed = () => process.env.PAYMENTS_LIVE_ENABLED === "true";
