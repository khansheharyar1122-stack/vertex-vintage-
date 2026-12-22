"use client";

import { useState } from "react";

export function NewsletterForm() {
  const [status, setStatus] = useState<"idle" | "submitted">("idle");

  return (
    <form
      className="flex w-full max-w-sm gap-2 sm:w-auto"
      onSubmit={(e) => {
        e.preventDefault();
        setStatus("submitted");
      }}
    >
      {status === "submitted" ? (
        <p className="py-2 text-xs text-accent">You&apos;re on the list &mdash; welcome to Trendora.</p>
      ) : (
        <>
          <input
            type="email"
            required
            placeholder="Enter your email"
            className="w-full rounded-sm border border-outline bg-surface-container px-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="whitespace-nowrap rounded-sm bg-accent px-4 py-2 font-display text-xs font-semibold uppercase text-on-accent"
          >
            Submit
          </button>
        </>
      )}
    </form>
  );
}
