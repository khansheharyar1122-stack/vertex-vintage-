import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { GarmentFlat } from "@/components/GarmentFlat";

export const metadata: Metadata = {
  title: "About Us: One-of-One Vintage Streetwear",
  description: "Vertex Vintage is a UK online shop for one-off vintage streetwear. How we measure, grade and describe every piece, flaws included.",
  alternates: { canonical: "/about" },
};

const POINTS = [
  {
    title: "Sized by tape measure",
    text: "Vintage sizing is unreliable, so every listing carries the label size and measurements in centimetres. We name the brand when we can identify it and leave it out when we can’t.",
  },
  {
    title: "Graded, flaws included",
    text: "Each piece is graded Excellent, Very Good or Good. If there’s a mark, a repair or a missing button, it’s written on the page.",
  },
  {
    title: "For anyone",
    text: "Most of what we sell is unisex. You can filter by men’s and women’s if that helps, but go by the measurements.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-ink text-bone">
        <div className="wrap grid items-center gap-8 py-10 lg:grid-cols-[1.3fr_1fr] lg:py-20">
          <div>
            <h1 className="headline text-[2.25rem] sm:text-5xl lg:text-[4rem]">What you wear is yours alone.</h1>
            <p className="mt-5 max-w-lg lg:text-lg text-bone-muted">
              Vertex Vintage is an online shop for vintage streetwear, delivering across the UK. We don’t restock.
              Each piece is the only one we have.
            </p>
          </div>
          <div className="flat flex justify-center">
            <GarmentFlat category="sportswear" className="h-56 w-auto lg:h-[420px]" />
          </div>
        </div>
      </section>
      <section className="wrap py-12 lg:py-20">
        <div className="grid gap-10 md:grid-cols-3 lg:gap-14">
          {POINTS.map((p) => (
            <div key={p.title} className="border-t border-on-surface pt-5">
              <h2 className="font-display text-xl font-semibold">{p.title}</h2>
              <p className="mt-3 text-on-surface-variant">{p.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <ButtonLink href="/products" size="lg">
            Shop all
          </ButtonLink>
          <ButtonLink href="/contact" size="lg" variant="secondary">
            Contact us
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
