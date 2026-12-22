"use client";

import { useEffect } from "react";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production, send this to an error-tracking service (Sentry, etc.)
    // instead of just the console.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-content flex-col items-center justify-center gap-4 px-margin-mobile text-center">
      <Icon name="error" size={40} className="text-error" />
      <h1 className="font-display text-xl font-bold uppercase text-on-surface">
        Something Went Wrong
      </h1>
      <p className="max-w-sm text-sm text-on-surface-variant">
        We hit an unexpected error loading this page. Please try again — if it keeps happening,
        our WhatsApp support can help.
      </p>
      <Button onClick={reset}>Try Again</Button>
    </div>
  );
}
