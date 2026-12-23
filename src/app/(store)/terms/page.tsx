import type { Metadata } from "next";
import Link from "next/link";
import { BusinessDetails, ContactEmail } from "@/components/BusinessDetails";
import { InfoPage } from "@/components/InfoPage";
import { isPayPalConfigured } from "@/lib/payments/paypal";
import { getSettings } from "@/lib/settings";
import { HOLD_MINUTES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms that apply when you buy from Vertex Vintage: orders, prices, payment, delivery, returns and your legal rights.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <InfoPage title="Terms and conditions" updated="22 December 2026">
      <p>These terms apply when you use this website or buy from it. Please read them before you order.</p>
      <h2>Who you’re buying from</h2>
      <BusinessDetails s={s} />
      <h2>What we sell</h2>
      <p>
        Everything here is second-hand and one of one. We describe each piece as accurately as we can, including
        its measurements, its condition and any flaws we find. Colours can look a little different from one
        screen to another. If we name a brand, it’s because that’s what the label or garment shows. We aren’t
        connected with those brands.
      </p>
      <h2>Ordering</h2>
      <p>
        Adding a piece to your bag doesn’t hold it. It’s held for you for up to {HOLD_MINUTES} minutes once you
        go to pay by card{isPayPalConfigured() && " or PayPal"}. If the payment isn’t finished in that time, it goes back on sale.
      </p>
      <p>
        Your order is an offer to buy. We accept it, and a contract is made, when we email you to confirm it. If
        we can’t accept it, for example because a piece has just been sold or was priced by mistake, we’ll tell
        you and refund anything you’ve paid.
      </p>
      <p>You must be 18 or over, or have permission from a parent or guardian, to order.</p>
      <h2>Prices and payment</h2>
      <p>
        Prices are in pounds sterling and include any VAT that applies. Delivery is charged separately and shown
        before you pay. You can pay with the methods shown at checkout.
        {s.codEnabled &&
          " With cash on delivery, the full amount is due when your order arrives, and the piece is yours once you’ve paid for it."}
      </p>
      <h2>Delivery, cancellations and returns</h2>
      <p>
        We only deliver within the UK. See <Link href="/shipping">delivery</Link> for options and costs, and{" "}
        <Link href="/returns">returns and refunds</Link> for your 14-day right to cancel and what happens if
        something’s wrong. Both pages are part of these terms.
      </p>
      <h2>Our responsibility to you</h2>
      <p>
        If we break these terms, we’re responsible for loss you suffer that was a foreseeable result. We supply
        goods for private use only, so we aren’t liable for business losses. We don’t limit our liability where
        the law doesn’t allow it, including for death or injury caused by our negligence, for fraud, or for your
        legal rights about the goods you buy.
      </p>
      <h2>Using this website</h2>
      <p>
        The Vertex Vintage name, logo, photos and text belong to us or are used with permission. Please don’t
        copy them for commercial use, interfere with the site, or try to get into parts of it that aren’t meant
        for you.
      </p>
      <h2>Complaints and the law</h2>
      <p>
        If something isn’t right, contact us <ContactEmail s={s} /> and we’ll do our best to sort it out. These
        terms are governed by the law of England and Wales. If you live in Scotland or Northern Ireland, you can
        also bring a claim in your own courts and keep the protection of your local law.
      </p>
      <p>We may update these terms. The version on this page when you order is the one that applies.</p>
    </InfoPage>
  );
}
