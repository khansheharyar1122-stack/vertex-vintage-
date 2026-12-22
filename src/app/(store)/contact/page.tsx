import type { Metadata } from "next";
import { BusinessDetails } from "@/components/BusinessDetails";
import { InfoPage } from "@/components/InfoPage";
import { getSettings } from "@/lib/settings";
import { generalInquiryLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach Vertex Vintage about an order, a piece or a return.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = await getSettings();
  const whatsapp = generalInquiryLink();
  return (
    <InfoPage title="Contact">
      {s.contactEmail || s.contactPhone || whatsapp ? (
        <>
          <p>Asking about an order? Include your order number, which starts with VV.</p>
          <ul className="!list-none !pl-0 text-lg">
            {s.contactEmail && (
              <li>
                <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>
              </li>
            )}
            {s.contactPhone && (
              <li>
                <a href={`tel:${s.contactPhone.replace(/\s/g, "")}`}>{s.contactPhone}</a>
              </li>
            )}
            {whatsapp && (
              <li>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  Message us on WhatsApp
                </a>
              </li>
            )}
          </ul>
        </>
      ) : (
        <p>We’re getting set up. Contact details will be here before the shop opens.</p>
      )}
      <h2>Who we are</h2>
      <BusinessDetails s={s} />
    </InfoPage>
  );
}
