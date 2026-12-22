import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { UnsubscribeForm } from "./UnsubscribeForm";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default function UnsubscribePage() {
  return (
    <InfoPage title="Unsubscribe">
      <p>Stop our emails about new pieces. You’ll still get emails about your orders.</p>
      <UnsubscribeForm />
    </InfoPage>
  );
}
