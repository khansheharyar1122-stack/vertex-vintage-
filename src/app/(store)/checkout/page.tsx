import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { paymentOptions } from "@/lib/payments/options";
import { getSettings } from "@/lib/settings";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const settings = await getSettings();
  return (
    <PageWrap>
      <PageTitle title="Checkout" />
      <CheckoutClient
        methods={settings.shippingMethods.filter((m) => m.active)}
        freeShippingOverPence={settings.freeShippingOverPence}
        payments={paymentOptions(settings)}
        returned={(await searchParams).payment}
      />
    </PageWrap>
  );
}
