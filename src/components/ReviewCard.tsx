import type { PublicReview } from "@/types";
import { formatDate } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { Stars } from "./Stars";

export function ReviewCard({ review: r }: { review: PublicReview }) {
  return (
    <article className="flex h-full flex-col border-t-2 border-on-surface pt-5">
      <span className="text-accent">
        <Stars rating={r.rating} />
      </span>
      <p className="mt-4 whitespace-pre-line text-lg leading-snug [overflow-wrap:anywhere]">{r.text}</p>
      <p className="mt-5 font-semibold">{r.name}</p>
      <p className="text-sm text-on-surface-variant">
        Bought {r.piece}, reviewed {formatDate(r.createdAt)}
      </p>
      {r.reply && (
        <div className="mt-4 border-l-2 border-outline-variant pl-4 text-[15px]">
          <p className="font-semibold">{SITE_NAME} replied</p>
          <p className="mt-1 whitespace-pre-line text-on-surface-variant [overflow-wrap:anywhere]">{r.reply}</p>
        </div>
      )}
    </article>
  );
}
