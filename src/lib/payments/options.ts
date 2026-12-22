import "server-only";
import { isEmailConfigured } from "@/lib/email";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { isOrderLinkConfigured } from "@/lib/orders/tokens";
import { MAX_COD_ITEMS, isSiteUrlReady } from "@/lib/site";
import type { PaymentMethod, StoreSettings } from "@/types";
import { isPayPalConfigured, isPayPalTestMode } from "./paypal";
import { isStripeConfigured, isStripeTestMode } from "./stripe";

export interface PaymentOption {
  method: PaymentMethod;
  testMode: boolean;
  maxPence: number | null;
  maxItems: number | null;
}

export const isServerReady = () => isFirebaseAdminConfigured && isOrderLinkConfigured() && isSiteUrlReady;

/** UK shops must say who they are before anyone can buy. */
export const hasTraderDetails = (s: StoreSettings) =>
  Boolean(s.legalName.trim() && s.legalAddress.trim() && s.contactEmail);

/**
 * Payment methods that can be used right now. Anything that makes a real sale
 * also needs order emails, because that's how customers get their confirmation
 * and cancellation rights in writing. Test payments work without them.
 */
export function paymentOptions(settings: StoreSettings): PaymentOption[] {
  if (!isServerReady() || !hasTraderDetails(settings)) return [];
  const out: PaymentOption[] = [];
  const add = (method: PaymentMethod, testMode: boolean, maxPence: number | null = null, maxItems: number | null = null) => {
    if (testMode || isEmailConfigured()) out.push({ method, testMode, maxPence, maxItems });
  };
  if (isStripeConfigured()) add("stripe", isStripeTestMode());
  if (isPayPalConfigured()) add("paypal", isPayPalTestMode());
  if (settings.codEnabled) add("cod", false, settings.codMaxPence, MAX_COD_ITEMS);
  return out;
}
