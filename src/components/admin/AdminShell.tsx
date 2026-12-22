"use client";

import type { User } from "firebase/auth";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import clsx from "clsx";
import { Button, ButtonLink } from "@/components/Button";
import { checkAdmin, type Result } from "@/lib/actions/admin";
import { signOutUser, subscribeToAuth } from "@/lib/firebase/auth";

type Call = <A extends unknown[], T>(
  action: (token: string, ...args: A) => Promise<Result<T>>,
  ...args: A
) => Promise<Result<T>>;

const CallContext = createContext<Call | null>(null);

/** Runs an admin action with a fresh ID token. The server does the checking. */
export function useAdmin(): Call {
  const call = useContext(CallContext);
  if (!call) throw new Error("useAdmin must be used inside the admin.");
  return call;
}

/** Loads admin data, with a way to load it again. */
export function useAdminData<T>(action: (token: string) => Promise<Result<T>>) {
  const call = useAdmin();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** True once an answer has come back, even if the answer is "nothing there". */
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(async () => {
    const r = await call(action);
    if (r.ok) {
      setLoaded(true);
      setData(r.data);
      setError(null);
    } else setError(r.error);
  }, [call, action]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loaded, reload };
}

const NAV = [
  { href: "/admin", label: "Home" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reports", label: "Sales" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [status, setStatus] = useState<"checking" | "ok" | string>("checking");

  useEffect(() => subscribeToAuth(setUser), []);
  const verify = useCallback(async (u: User) => {
    setStatus("checking");
    try {
      const r = await checkAdmin(await u.getIdToken());
      setStatus(r.ok ? "ok" : r.error);
    } catch {
      setStatus("We couldn’t check your access. Check your connection and try again.");
    }
  }, []);
  useEffect(() => {
    if (user) verify(user);
  }, [user, verify]);

  const call = useCallback<Call>(
    async (action, ...args) => {
      try {
        if (!user) return { ok: false, error: "Sign in again to continue." };
        return await action(await user.getIdToken(), ...args);
      } catch {
        return { ok: false, error: "We couldn’t reach the server. Check your connection and try again." };
      }
    },
    [user]
  );

  if (user === undefined || (user && status === "checking"))
    return <p role="status" className="p-8">Checking your access…</p>;
  if (!user)
    return (
      <Gate title="Shop admin">
        <p>Sign in with an admin account.</p>
        <ButtonLink href={`/login?next=${encodeURIComponent(pathname)}`}>Sign in</ButtonLink>
      </Gate>
    );
  if (status !== "ok")
    return (
      <Gate title="No access">
        <p>{status}</p>
        <p className="break-all text-on-surface-variant">Signed in as {user.email}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => verify(user)}>Try again</Button>
          <Button variant="secondary" onClick={() => signOutUser()}>
            Sign out
          </Button>
        </div>
      </Gate>
    );

  const isCurrent = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  return (
    <CallContext.Provider value={call}>
      <header className="bg-ink text-bone">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/admin" aria-label="Admin home">
            <Image src="/brand/mark.png" alt="" width={444} height={276} priority className="h-8 w-auto" />
          </Link>
          <nav aria-label="Admin" className="hidden gap-6 sm:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isCurrent(n.href) ? "page" : undefined} className={clsx("border-b py-1", isCurrent(n.href) ? "border-bone" : "border-transparent text-bone-muted hover:text-bone")}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="py-2 underline underline-offset-4">
              View shop
            </Link>
            <button type="button" onClick={() => signOutUser()} className="py-2 underline underline-offset-4">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:pb-16">{children}</main>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink-line bg-ink pb-[env(safe-area-inset-bottom)] text-bone sm:hidden">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={isCurrent(n.href) ? "page" : undefined} className={clsx("flex h-14 items-center justify-center border-t-2 text-[13px]", isCurrent(n.href) ? "border-accent-light font-semibold" : "border-transparent text-bone-muted")}>
            {n.label}
          </Link>
        ))}
      </nav>
    </CallContext.Provider>
  );
}

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 px-5 py-20">
      <h1 className="headline text-3xl">{title}</h1>
      {children}
    </main>
  );
}
