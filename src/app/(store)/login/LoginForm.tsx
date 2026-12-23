"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { GoogleButton } from "@/components/GoogleButton";
import { Notice } from "@/components/Notice";
import { PasswordField } from "@/components/PasswordField";
import { resetPassword, signIn } from "@/lib/firebase/auth";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  // The shop's own login is email and password only.
  const admin = /^\/admin(\/|$|\?)/.test(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await signIn(email.trim(), password);
    if (result.ok) return router.push(next);
    setBusy(false);
    setError(result.error);
  }

  async function forgot() {
    if (!email.trim()) return setError("Enter your email first, then choose “Forgot password”.");
    setError(null);
    const result = await resetPassword(email.trim());
    if (result.ok) setResetSent(true);
    else setError(result.error);
  }

  return (
    <AuthFrame
      title={admin ? "Shop admin" : "Sign in"}
      intro={admin ? "Orders, stock and settings." : "Your orders and their tracking, in one place."}
      art={admin ? "jackets" : "sweatshirts-hoodies"}
    >
      {!admin && <GoogleButton onDone={() => router.push(next)} />}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div>
          <PasswordField autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={forgot} className="mt-1 min-h-10 text-sm underline underline-offset-4">
            Forgot password
          </button>
        </div>
        {resetSent && <Notice tone="success">If that email has an account, a reset link is on its way.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      {!admin && (
        <p className="mt-8 border-t border-outline-variant pt-6">
          New here?{" "}
          <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-link font-semibold">
            Create an account
          </Link>
        </p>
      )}
    </AuthFrame>
  );
}
