import type { Metadata } from "next";
import Link from "next/link";
import { BusinessDetails, ContactEmail } from "@/components/BusinessDetails";
import { InfoPage } from "@/components/InfoPage";
import { GA_ID, META_PIXEL_ID, TIKTOK_PIXEL_ID } from "@/lib/tracker-ids";
import { isPayPalConfigured } from "@/lib/payments/paypal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal information Vertex Vintage collects, why, and what you can ask us to do with it.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const s = await getSettings();
  const ads = [META_PIXEL_ID && "Meta", TIKTOK_PIXEL_ID && "TikTok"].filter(Boolean).join(" and ");
  return (
    <InfoPage title="Privacy policy" updated="23 December 2026">
      <p>This explains what we do with your personal information when you use this website or buy from us.</p>
      <h2>Who is responsible</h2>
      <BusinessDetails s={s} />
      <h2>What we collect and why</h2>
      <ul>
        <li>
          <b>Orders.</b> Your name, email, phone number, delivery address, what you bought and whether it was
          paid. We need this to carry out our contract with you, and to keep the records the law requires.
        </li>
        <li>
          <b>Accounts.</b> Your name, email and password, if you choose to create one. Passwords are handled by
          Google Firebase and we can’t see them. If you continue with Google instead, Google gives us your name,
          email address and profile picture link. We use this to provide the account you asked for.
        </li>
        <li>
          <b>Emails about new pieces.</b> Your email address, only if you sign up. We rely on your consent, which
          you can withdraw at any time on the <Link href="/unsubscribe">unsubscribe page</Link> or by emailing us.
        </li>
        <li>
          <b>Security.</b> A scrambled version of your IP address, kept briefly to block abuse of checkout. We
          have a legitimate interest in protecting the shop.
        </li>
        <li>
          <b>Reviews.</b> If you review an order, we show your review, the name you chose, what you bought and the
          date. We have a legitimate interest in letting other people see it. Ask us and we’ll take it down.
        </li>
        <li>
          <b>Messages.</b> What you send us when you get in touch, so that we can answer.
        </li>
      </ul>
      <p>
        We never see or store your card number. Card payments are made on Stripe’s page
        {isPayPalConfigured()
          ? " and PayPal payments on PayPal’s, and each uses your information under its own privacy policy."
          : ", which uses your information under its own privacy policy."}
      </p>
      <h2>Who we share it with</h2>
      <p>
        Companies that help us run the shop, only as far as they need it: our hosting provider, Google Firebase
        (database, sign-in and photos), Stripe{isPayPalConfigured() && " and PayPal"} (payments), our email provider, and the courier
        delivering your order. We may also share information when the law requires it. We don’t sell it.
      </p>
      <p>
        Some of these companies handle information outside the UK. When they do, it’s protected by UK adequacy
        regulations or by contract terms approved for UK data protection law.
      </p>
      <h2>How long we keep it</h2>
      <p>
        Order records are kept for six years after the end of the tax year they fall in, for tax and legal
        reasons. Account details are kept until you ask us to close the account. Sign-ups for our emails are kept
        until you unsubscribe.
      </p>
      <h2 id="cookies">Cookies and similar storage</h2>
      <p>Some storage is needed for the shop to work, so we don’t ask before using it:</p>
      <ul>
        <li>your bag, wishlist and cookie choices, kept in your browser</li>
        <li>keeping you signed in, if you have an account</li>
        <li>cookies that let you open your own order and return safely from a payment page</li>
      </ul>
      {GA_ID || ads ? (
        <>
          <p>We only use these if you agree, and you can change your mind from “Cookie settings” in the footer:</p>
          <ul>
            {GA_ID && <li>Google Analytics, to understand how the shop is used</li>}
            {ads && <li>{ads}, to measure and improve our advertising</li>}
          </ul>
        </>
      ) : (
        <p>We don’t use analytics or advertising cookies.</p>
      )}
      <h2>Your rights</h2>
      <p>
        You can ask for a copy of your information, ask us to correct, delete or stop using it, object to how
        we use it, or ask for it in a form you can take elsewhere. <ContactEmail s={s} email="Email" page="Ask through" />. It’s free and
        we’ll reply within one month.
      </p>
      <p>
        If you’re unhappy with how we’ve handled your information, please tell us first so we can fix it. You can
        also complain to the{" "}
        <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">
          Information Commissioner’s Office
        </a>
        .
      </p>
    </InfoPage>
  );
}
