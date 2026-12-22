"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn, resetPassword } from "@/lib/firebase/auth";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await signIn(email, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/account");
  }

  async function handleForgotPassword() {
    if (!email) {
      setError("Enter your email above first, then tap Forgot Password.");
      return;
    }
    setError(null);
    const result = await resetPassword(email);
    if (result.ok) setResetSent(true);
    else setError(result.error);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-margin-mobile py-16">
      <h1 className="font-display text-2xl font-bold uppercase text-on-surface">
        Sign In
      </h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Access your orders, saved vault, and delivery addresses.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
        />
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          >
            <Icon name={showPassword ? "visibility_off" : "visibility"} size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleForgotPassword}
          className="self-end text-xs text-accent"
        >
          Forgot password?
        </button>

        {resetSent && (
          <p className="text-xs text-accent">Password reset email sent &mdash; check your inbox.</p>
        )}
        {error && (
          <p className="rounded-sm border border-error-container bg-error-container/20 px-3 py-2 text-xs text-error">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? "Signing In..." : "Sign In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-on-surface-variant">
        New to Trendora?{" "}
        <Link href="/signup" className="text-accent">
          Create an account
        </Link>
      </p>
    </div>
  );
}
