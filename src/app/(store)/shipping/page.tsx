import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { ContactEmail } from "@/components/BusinessDetails";
import { formatGBP } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "UK Delivery",
  description: "Delivery options, prices and tracking for Vertex Vintage orders to England, Scotland, Wales and Northern Ireland.",
  alternates: { canonical: "/shipping" },
};

export default async function ShippingPage() {
  const s = await getSettings();
  const methods = s.shippingMethods.filter((m) => m.active);
  return (
    <InfoPage title="Delivery">
      <p>We deliver to addresses in England, Scotland, Wales and Northern Ireland.</p>
      <h2>Options and prices</h2>
      {methods.length ? (
        <>
          <table className="mb-4 w-full max-w-xl text-left [overflow-wrap:anywhere]">
            <thead className="border-b border-on-surface text-sm">
              <tr>
                <th className="py-2 pr-4">Service</th>
                <th className="py-2 pr-4">Estimated time</th>
                <th className="py-2 text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m) => (
                <tr key={m.id} className="border-b border-outline-variant">
                  <td className="py-3 pr-4">{m.name}</td>
                  <td className="py-3 pr-4">{m.estimate || "Shown at checkout"}</td>
                  <td className="py-3 text-right">{m.pricePence ? formatGBP(m.pricePence) : "Free"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.freeShippingOverPence != null && (
            <p>Delivery is free on orders of {formatGBP(s.freeShippingOverPence)} or more, after any discount.</p>
          )}
        </>
      ) : (
        <p>Delivery options will be listed here before the shop opens.</p>
      )}
      <h2>Tracking</h2>
      <p>
        We email you when your order is sent, with the courier’s name and a tracking number if the service has
        one. You can also check progress from the link in your confirmation email or from your account.
      </p>
      <h2>If it’s late or doesn’t arrive</h2>
      <p>
        Unless we’ve agreed another date with you, we must deliver within 30 days of your order. Your order is
        our responsibility until it reaches you, so if it’s lost or damaged on the way, tell us{" "}
        <ContactEmail s={s} /> and we’ll put it right. Because each piece is one of one, that usually means a
        refund instead of a replacement.
      </p>
      {s.codEnabled && (
        <>
          <h2>Cash on delivery</h2>
          <p>
            Pay the full amount in cash when your parcel arrives.
            {s.codMaxPence != null && ` It’s available on orders up to ${formatGBP(s.codMaxPence)}.`}
          </p>
        </>
      )}
    </InfoPage>
  );
}
