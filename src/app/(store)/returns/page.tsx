import type { Metadata } from "next";
import { ContactEmail } from "@/components/BusinessDetails";
import { InfoPage } from "@/components/InfoPage";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Returns and Refunds",
  description: "You have 14 days after delivery to change your mind. How to cancel, return or report a problem with a Vertex Vintage order.",
  alternates: { canonical: "/returns" },
};

export default async function ReturnsPage() {
  const s = await getSettings();
  return (
    <InfoPage title="Returns and refunds" updated="22 December 2026">
      <h2 className="!mt-0">If you change your mind</h2>
      <p>
        You can cancel for any reason from the moment you order until 14 days after the day your order arrives.
        If your order came in more than one parcel, the 14 days start from the last one.
      </p>
      <ul>
        <li>
          Tell us clearly that you’re cancelling, <ContactEmail s={s} email="by emailing" />. Include your order number.
          You can use the form at the bottom of this page, but you don’t have to.
        </li>
        <li>Send the piece back within 14 days of telling us.</li>
        <li>You pay for the return postage. Keep proof of postage.</li>
      </ul>
      <h2>Your refund</h2>
      <p>
        We refund the price of the piece and what you paid for delivery, up to the cost of our cheapest standard
        option. We do this within 14 days of getting the piece back, or of you showing us proof that you’ve sent
        it if that’s sooner. The money goes back to the way you paid, at no charge to you.
        {s.codEnabled && " For cash on delivery we’ll agree with you how to send it."}
      </p>
      <p>
        Try pieces on as you would in a shop. If something comes back worn, washed, altered or damaged beyond
        that, we may reduce the refund to reflect the lost value.
      </p>
      <h2>If something’s wrong</h2>
      <p>
        If a piece is faulty, isn’t as described or isn’t what you ordered, tell us as soon as you can. Within 30
        days of receiving it you can reject it for a full refund, and we’ll cover the cost of getting it back.
        After 30 days you may still be entitled to a repair, a replacement or a refund.
      </p>
      <p>
        Wear and flaws that we described or showed on the product page aren’t faults. Anything we missed is our
        responsibility.
      </p>
      <h2>Your legal rights</h2>
      <p>
        Nothing here takes away your rights under the Consumer Rights Act 2015 or the Consumer Contracts
        (Information, Cancellation and Additional Charges) Regulations 2013. For free advice, visit{" "}
        <a href="https://www.citizensadvice.org.uk/consumer/" target="_blank" rel="noopener noreferrer">
          Citizens Advice
        </a>
        .
      </p>
      <h2>Cancellation form</h2>
      <div className="max-w-[68ch] border border-outline-variant bg-surface-container-lowest p-5">
        <p>
          To {s.legalName || "Vertex Vintage"}
          {s.legalAddress && `, ${s.legalAddress.replace(/\n/g, ", ")}`}
          {s.contactEmail && `, ${s.contactEmail}`}:
        </p>
        <p>I give notice that I cancel my contract of sale of the following goods:</p>
        <p className="!mb-0">
          Order number and items:
          <br />
          Ordered on / received on:
          <br />
          Name:
          <br />
          Address:
          <br />
          Signature (only if sent on paper):
          <br />
          Date:
        </p>
      </div>
    </InfoPage>
  );
}
