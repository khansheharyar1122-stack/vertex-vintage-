import "server-only";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { isOrderLinkConfigured } from "@/lib/orders/tokens";
import type { PaymentMethod, StoreSettings } from "@/types";
import { isPayPalConfigured, isPayPalTestMode } from "./paypal";
import { isStripeConfigured, isStripeTestMode } from "./stripe";

export interface PaymentOption {
  method: PaymentMethod;
  testMode: boolean;
  maxPence: number | null;
}

export const isCheckoutReady = () => isFirebaseAdminConfigured && isOrderLinkConfigured();

/** Payment methods that can actually be used right now. */
export function paymentOptions(settings: StoreSettings): PaymentOption[] {
  if (!isCheckoutReady()) return [];
  const out: PaymentOption[] = [];
  if (isStripeConfigured()) out.push({ method: "stripe", testMode: isStripeTestMode(), maxPence: null });
  if (isPayPalConfigured()) out.push({ method: "paypal", testMode: isPayPalTestMode(), maxPence: null });
  if (settings.codEnabled) out.push({ method: "cod", testMode: false, maxPence: settings.codMaxPence });
  return out;
}
