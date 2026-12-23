"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { Notice } from "@/components/Notice";
import { submitReview } from "@/lib/actions/reviews";

const WORDS = ["", "Poor", "Not great", "OK", "Good", "Excellent"];

export function ReviewForm({ orderId, name }: { orderId: string; name: string }) {
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done)
    return (
      <Notice tone="success">Thank you. We’ll read your review and put it up on the shop, whatever the score.</Notice>
    );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError(null);
        const r = await submitReview(orderId, { rating, name: f.get("name"), text: f.get("text") }).catch(() => ({
          ok: false as const,
          error: "We couldn’t reach the shop. Check your connection and try again.",
        }));
        setBusy(false);
        if (r.ok) setDone(true);
        else setError(r.error);
      }}
      className="grid gap-5"
    >
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Your rating</legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <span className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="flex h-12 w-11 cursor-pointer items-center justify-center text-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                <span className="sr-only">
                  {n} {n === 1 ? "star" : "stars"}, {WORDS[n]}
                </span>
                <Icon name="star" size={32} filled={n <= rating} />
              </label>
            ))}
          </span>
          <span aria-hidden="true">{WORDS[rating]}</span>
        </div>
      </fieldset>
      <div>
        <label htmlFor="review-text" className="mb-1.5 block text-sm font-semibold">
          How was it?
        </label>
        <textarea id="review-text" name="text" rows={5} maxLength={1500} required className="field" placeholder="Did it match the photos and measurements? How was delivery?" />
      </div>
      <Field label="Name to show" name="name" defaultValue={name} maxLength={40} required hint="A first name is fine. It appears with what you bought." />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" size="lg" disabled={busy} className="justify-self-start">
        {busy ? "Sending…" : "Send review"}
      </Button>
    </form>
  );
}
