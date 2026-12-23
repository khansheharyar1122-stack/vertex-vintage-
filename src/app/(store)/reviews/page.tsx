import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageTitle } from "@/components/PageTitle";
import { ReviewCard } from "@/components/ReviewCard";
import { Stars } from "@/components/Stars";
import { HIDE_REASONS, summarise } from "@/lib/review-rules";
import { getPublishedReviews } from "@/lib/reviews";

export const metadata: Metadata = {
  title: "Reviews",
  description: "What customers say about buying one-off vintage from Vertex Vintage. Every review is tied to a real order.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage() {
  const reviews = await getPublishedReviews();
  const { count, average } = summarise(reviews);
  return (
    <PageWrap>
      <PageTitle title="Reviews">Only people who have received an order can leave one.</PageTitle>
      {count ? (
        <>
          <div className="-mt-4 mb-12 flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="headline text-6xl tabular-nums">{average}</p>
            <div>
              <p className="text-accent">
                <Stars rating={average} size={26} />
              </p>
              <p className="mt-1 text-on-surface-variant">
                Average of all {count} {count === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>
          <h2 className="sr-only">All reviews, newest first</h2>
          <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id}>
                <ReviewCard review={r} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="No reviews yet" action={<ButtonLink href="/products">Shop all</ButtonLink>}>
          They’ll appear here once people have their first orders.
        </EmptyState>
      )}
      <section className="prose-page mt-16 border-t border-on-surface pt-2">
        <h2>How our reviews work</h2>
        <p>
          Once an order has arrived, its buyer can review it from their <Link href="/account">order page</Link>. Each
          order gets one review. We don’t pay or give anything in return, and we don’t write or buy reviews.
        </p>
        <p>
          We read each review before it goes up. Good or bad, it’s published as written. We only leave one out if it’s one
          of these:
        </p>
        <ul>
          {HIDE_REASONS.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p>
          The average counts every review shown here. If you think one is fake or unfair,{" "}
          <Link href="/contact">tell us</Link> and we’ll look into it.
        </p>
      </section>
    </PageWrap>
  );
}
