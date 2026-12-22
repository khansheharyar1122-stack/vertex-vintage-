import "server-only";

export interface ProviderPayment {
  ref: string;
  amountPence: number;
  currency: string;
}

/** The deliberate switch between sandbox and real money. */
export const liveAllowed = () => process.env.PAYMENTS_LIVE_ENABLED === "true";
