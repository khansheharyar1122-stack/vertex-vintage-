"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { resetPassword, signIn } from "@/lib/firebase/auth";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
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
    <AuthFrame>
      <h1 className="headline text-4xl lg:text-5xl">Sign in</h1>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div>
          <Field label="Password" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="mt-1 flex justify-between text-sm">
            <button type="button" aria-pressed={show} onClick={() => setShow((v) => !v)} className="min-h-10 underline underline-offset-4">
              {show ? "Hide password" : "Show password"}
            </button>
            <button type="button" onClick={forgot} className="min-h-10 underline underline-offset-4">
              Forgot password
            </button>
          </div>
        </div>
        {resetSent && <Notice tone="success">If that email has an account, a reset link is on its way.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-6">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-link">
          Create an account
        </Link>
      </p>
    </AuthFrame>
  );
}
