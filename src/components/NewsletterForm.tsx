"use client";

import Link from "next/link";
import { useState } from "react";
import { subscribe } from "@/lib/actions/newsletter";
import { trackOnly } from "@/lib/analytics";
import { Button } from "./Button";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (result?.ok) return <p role="status">{result.message}</p>;

  return (
    <form
      className="w-full max-w-lg lg:justify-self-end"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const answer = await subscribe(email).catch(() => ({ ok: false, message: "That didn't work. Please try again." }));
        if (answer.ok) trackOnly("generate_lead", { form: "newsletter" });
        setResult(answer);
        setBusy(false);
      }}
    >
      <label htmlFor="newsletter-email" className="mb-2 block text-sm">
        Get an email when new pieces drop
      </label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-w-0 flex-1 rounded-[2px] border border-bone-muted bg-transparent px-3.5 py-3.5 text-base text-bone"
        />
        <Button type="submit" variant="inverse" size="lg" disabled={busy}>
          {busy ? "Signing up…" : "Sign up"}
        </Button>
      </div>
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm">
          {result.message}
        </p>
      )}
      <p className="mt-2 text-sm text-bone-muted">
        <Link href="/unsubscribe" className="underline underline-offset-4">
          Unsubscribe
        </Link>{" "}
        whenever you like. See our{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
