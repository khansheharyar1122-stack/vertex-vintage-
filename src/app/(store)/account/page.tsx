"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "firebase/auth";
import { subscribeToAuth, signOutUser, isFirebaseConfigured } from "@/lib/firebase/auth";
import { useOrderStore } from "@/lib/orders";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function AccountPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const orders = useOrderStore((s) => s.orders);

  useEffect(() => {
    const unsubscribe = subscribeToAuth(setUser);
    return unsubscribe;
  }, []);

  if (user === undefined) return null;

  if (!user) {
    return (
      <div className="mx-auto flex max-w-content flex-col items-center gap-4 px-margin-mobile py-24 text-center">
        <Icon name="person" size={36} className="text-on-surface-variant" />
        <h1 className="font-display text-xl font-bold uppercase text-on-surface">
          Sign In to View Your Account
        </h1>
        {!isFirebaseConfigured && (
          <p className="max-w-sm text-xs text-on-surface-variant">
            Firebase isn&apos;t configured in this environment yet &mdash; add your project
            credentials to <code>.env.local</code> to enable real accounts.
          </p>
        )}
        <div className="flex gap-3">
          <Link href="/login">
            <Button>Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button variant="secondary">Create Account</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            Account Overview
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase text-on-surface sm:text-3xl">
            {user.displayName || user.email}
          </h1>
        </div>
        <Button variant="secondary" onClick={() => signOutUser()}>
          Sign Out
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-md border border-outline-variant p-4">
          <p className="font-display text-xl font-bold text-on-surface">{orders.length}</p>
          <p className="text-[11px] text-on-surface-variant">Total Orders</p>
        </div>
        <div className="rounded-md border border-outline-variant p-4">
          <p className="font-display text-xl font-bold text-on-surface">
            {orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length}
          </p>
          <p className="text-[11px] text-on-surface-variant">Active</p>
        </div>
        <div className="rounded-md border border-outline-variant p-4">
          <p className="font-display text-xl font-bold text-on-surface">
            {formatPKR(orders.reduce((sum, o) => sum + o.total, 0))}
          </p>
          <p className="text-[11px] text-on-surface-variant">Total Spend</p>
        </div>
        <div className="rounded-md border border-outline-variant p-4">
          <p className="font-display text-xl font-bold text-on-surface">
            {orders.filter((o) => o.status === "cancelled").length}
          </p>
          <p className="text-[11px] text-on-surface-variant">Cancelled</p>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="mb-4 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
          My Orders
        </h2>
        {orders.length === 0 ? (
          <div className="rounded-md border border-outline-variant py-16 text-center">
            <p className="text-sm text-on-surface-variant">No orders yet.</p>
            <Link href="/products" className="mt-3 inline-block">
              <Button variant="secondary" size="sm">
                Browse Products
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-3 rounded-md border border-outline-variant p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-display text-sm font-semibold text-on-surface">
                    #{order.orderNumber}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {new Date(order.createdAt).toLocaleDateString("en-PK", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    &middot; {order.items.length} items
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="rounded-sm bg-surface-container-high px-2 py-1 text-[10px] font-display font-semibold uppercase tracking-wide text-on-surface">
                    {order.status}
                  </span>
                  <span className="font-display text-sm font-bold text-on-surface">
                    {formatPKR(order.total)}
                  </span>
                  <Link
                    href={`/order-confirmation/${order.orderNumber}`}
                    className="text-xs font-semibold text-accent"
                  >
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
