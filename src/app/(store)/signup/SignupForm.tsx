"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { signUp } from "@/lib/firebase/auth";

export function SignupForm({ next }: { next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password.trim().length < 8) return setError("Use at least 8 characters for your password. Spaces at the ends don’t count.");
    setBusy(true);
    const result = await signUp({ ...form, email: form.email.trim(), phone: "" });
    if (result.ok) return router.push(next);
    setBusy(false);
    setError(result.error);
  }

  return (
    <AuthFrame>
      <h1 className="headline text-4xl lg:text-5xl">Create an account</h1>
      <p className="mt-3 text-on-surface-variant">Keep your orders in one place. You can also check out without one.</p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
        <Field label="Full name" autoComplete="name" required value={form.fullName} onChange={set("fullName")} />
        <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
        <Field label="Password" type="password" autoComplete="new-password" required hint="At least 8 characters." value={form.password} onChange={set("password")} />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-sm text-on-surface-variant">
          We use your details as described in our{" "}
          <Link href="/privacy" className="text-link">
            privacy policy
          </Link>
          .
        </p>
      </form>
      <p className="mt-6">
        Already have one?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-link">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
