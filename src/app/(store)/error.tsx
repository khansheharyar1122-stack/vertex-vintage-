"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/Button";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap flex flex-col items-start gap-5 py-20">
      <h1 className="headline text-[2rem]">This page didn’t load</h1>
      <p className="max-w-md text-lg text-on-surface-variant">
        Something went wrong on our side. Your bag is safe. Try again, or go back to the shop.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/products" variant="secondary">
          Shop all
        </ButtonLink>
      </div>
    </div>
  );
}
