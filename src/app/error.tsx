"use client";

import { useEffect } from "react";
import { Button } from "@/components/Button";

/** Catches failures in the shop's own header and footer, so it uses neither. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-5 bg-ink px-margin-mobile text-bone lg:px-margin">
      <h1 className="headline text-[2rem] sm:text-5xl">We’ll be right back</h1>
      <p className="max-w-md text-lg text-bone-muted">The shop isn’t loading at the moment. Your bag is safe. Try again in a minute.</p>
      <Button variant="inverse" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
