"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { unsubscribe } from "@/lib/actions/newsletter";

export function UnsubscribeForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (result?.ok) return <Notice tone="success">{result.message}</Notice>;
  return (
    <form
      className="mt-6 flex max-w-md flex-col items-start gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setResult(await unsubscribe(email).catch(() => ({ ok: false, message: "That didn’t work. Please try again." })));
        setBusy(false);
      }}
    >
      <Field label="Email" type="email" autoComplete="email" required className="w-full" value={email} onChange={(e) => setEmail(e.target.value)} />
      {result && <Notice tone="error">{result.message}</Notice>}
      <Button type="submit" disabled={busy}>
        {busy ? "One moment…" : "Unsubscribe"}
      </Button>
    </form>
  );
}
