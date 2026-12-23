import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "About us",
  description: "Vertex Vintage sells one-off vintage streetwear to customers across the UK.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage title="Curated vintage. Individual style.">
      <p className="text-lg">
        Vertex Vintage is an online shop for vintage streetwear, delivering across the UK. We don’t restock.
        Each piece is the only one we have, so what you wear is yours alone.
      </p>
      <h2>What you see on a product page</h2>
      <p>
        Vintage sizing is unreliable, so every listing carries the label size and measurements in centimetres.
        We name the brand when we can identify it and leave it out when we can’t.
      </p>
      <p>
        Each piece is graded Excellent, Very Good or Good. If there’s a mark, a repair or a missing button, it’s
        written on the page.
      </p>
      <h2>For anyone</h2>
      <p>
        Most of what we sell is unisex. You can filter by men’s and women’s if that helps, but go by the
        measurements.
      </p>
      <div className="mt-8">
        <ButtonLink href="/products" size="lg" className="no-underline">
          Shop all
        </ButtonLink>
      </div>
    </InfoPage>
  );
}
