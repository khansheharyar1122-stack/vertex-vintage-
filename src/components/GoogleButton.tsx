"use client";

import { useEffect, useState } from "react";
import { prepareSignIn, signInWithGoogle } from "@/lib/firebase/auth";
import { Notice } from "./Notice";

/** Google refuses to sign people in inside these apps' own browsers. */
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|Pinterest\/|; wv\)/i;

/** "Continue with Google" and the divider under it. New customers get an account. */
export function GoogleButton({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    if (IN_APP.test(navigator.userAgent)) setInApp(true);
    else prepareSignIn();
  }, []);

  async function go() {
    setError(null);
    setBusy(true);
    const result = await signInWithGoogle();
    if (result.ok) return onDone();
    setBusy(false);
    setError(result.error);
  }

  if (inApp)
    return (
      <Notice className="mb-7">To use Google, open this page in Safari or Chrome. Your email works here.</Notice>
    );

  return (
    <div className="mb-7">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-[2px] border border-on-surface/70 bg-surface-container-lowest px-6 font-display font-semibold transition-colors hover:bg-surface-container-low disabled:cursor-wait disabled:opacity-60"
      >
        <GoogleMark />
        {busy ? "Waiting for Google…" : "Continue with Google"}
      </button>
      {error && (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      )}
      <p className="mt-7 flex items-center gap-4 text-sm text-on-surface-variant before:h-px before:flex-1 before:bg-outline-variant after:h-px after:flex-1 after:bg-outline-variant">
        or use your email
      </p>
    </div>
  );
}

/** Google's own mark, in the colours its brand rules require. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width={20} height={20} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
