"use client";

import type { User } from "firebase/auth";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import clsx from "clsx";
import { Button, ButtonLink } from "@/components/Button";
import { Icon, type IconName } from "@/components/Icon";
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

const NAV: { href: string; label: string; icon: IconName; phone?: boolean }[] = [
  { href: "/admin", label: "Home", icon: "home", phone: true },
  { href: "/admin/orders", label: "Orders", icon: "orders", phone: true },
  { href: "/admin/products", label: "Products", icon: "tag", phone: true },
  { href: "/admin/homepage", label: "Homepage", icon: "layout" },
  { href: "/admin/categories", label: "Categories", icon: "grid" },
  { href: "/admin/coupons", label: "Promo codes", icon: "ticket" },
  { href: "/admin/reviews", label: "Reviews", icon: "star" },
  { href: "/admin/reports", label: "Sales", icon: "chart", phone: true },
  { href: "/admin/settings", label: "Settings", icon: "settings", phone: true },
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
    return (
      <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink text-bone">
        <Image src="/brand/mark.png" alt="" width={444} height={276} priority className="h-auto w-32 animate-pulse" />
        Opening your shop…
      </div>
    );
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
      <div className="lg:grid lg:grid-cols-[232px_1fr]">
        <aside aria-label="Sidebar" className="hidden bg-ink text-bone lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto">
          <Link href="/admin" aria-label="Admin home" className="px-6 pb-8 pt-7">
            <Image src="/brand/logo.png" alt="" width={1220} height={820} priority className="h-auto w-28" />
          </Link>
          <nav aria-label="Admin" className="flex flex-col gap-0.5 px-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isCurrent(n.href) ? "page" : undefined}
                className={clsx("flex min-h-11 items-center gap-3 rounded-sm px-3", isCurrent(n.href) ? "bg-bone font-semibold text-ink" : "text-bone-muted hover:bg-ink-raised hover:text-bone")}
              >
                <Icon name={n.icon} size={20} />
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col px-3 pb-5 pt-8 text-[15px]">
            <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-sm px-3 text-bone-muted hover:bg-ink-raised hover:text-bone">
              <Icon name="external" size={20} /> View shop
            </a>
            <button type="button" onClick={() => signOutUser()} className="flex min-h-11 items-center gap-3 rounded-sm px-3 text-left text-bone-muted hover:bg-ink-raised hover:text-bone">
              <Icon name="logout" size={20} /> Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex h-14 items-center justify-between bg-ink px-4 text-bone lg:hidden">
            <Link href="/admin" aria-label="Admin home">
              <Image src="/brand/mark.png" alt="" width={444} height={276} priority className="h-8 w-auto" />
            </Link>
            <div className="-mr-2 flex">
              <a href="/" target="_blank" rel="noopener" aria-label="View shop" className="flex h-11 w-11 items-center justify-center">
                <Icon name="external" size={22} />
              </a>
              <button type="button" onClick={() => signOutUser()} aria-label="Sign out" className="flex h-11 w-11 items-center justify-center">
                <Icon name="logout" size={22} />
              </button>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
        </div>
      </div>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink-line bg-ink pb-[env(safe-area-inset-bottom)] text-bone lg:hidden">
        {NAV.filter((n) => n.phone).map((n) => (
          <Link key={n.href} href={n.href} aria-current={isCurrent(n.href) ? "page" : undefined} className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-xs", isCurrent(n.href) ? "font-semibold text-bone" : "text-bone-muted")}>
            <Icon name={n.icon} size={22} className={isCurrent(n.href) ? "text-accent-light" : undefined} />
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
