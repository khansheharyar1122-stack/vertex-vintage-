"use client";

import type { User } from "firebase/auth";
import { useEffect, useState } from "react";
import { Badge } from "@/components/Badge";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageTitle";
import { forgetOrders, getMyOrders, type OrderSummary } from "@/lib/actions/account";
import { signOutUser, subscribeToAuth } from "@/lib/firebase/auth";
import { formatDate, formatGBP } from "@/lib/format";
import { ORDER_LABELS } from "@/lib/order-labels";

export function AccountClient() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeToAuth(setUser), []);
  useEffect(() => {
    if (!user) return;
    let stale = false;
    user
      .getIdToken()
      .then(getMyOrders)
      .then((r) => {
        if (stale) return;
        if (r.ok) setOrders(r.orders);
        else setError(r.error);
      })
      .catch(() => !stale && setError("We couldn’t load your orders. Try again."));
    return () => {
      stale = true;
    };
  }, [user]);

  if (user === undefined) return <p role="status" className="wrap py-14">Loading your account…</p>;
  if (!user)
    return (
      <div className="wrap pb-20">
        <PageTitle title="Your account" />
        <EmptyState
          art="sweatshirts-hoodies"
          title="Sign in to see your orders"
          action={
            <>
              <ButtonLink href="/login">Sign in</ButtonLink>
              <ButtonLink href="/signup" variant="secondary">
                Create an account
              </ButtonLink>
            </>
          }
        >
          Ordered as a guest? Use the link in your confirmation email instead.
        </EmptyState>
      </div>
    );

  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="headline text-4xl">Your orders</h1>
          <p className="mt-2 break-all text-on-surface-variant">{user.email}</p>
        </div>
        <Button variant="secondary" onClick={async () => {
            await forgetOrders().catch(() => {});
            await signOutUser();
          }}>
          Sign out
        </Button>
      </div>
      <div className="mt-8">
        {error ? (
          <Notice tone="error">{error}</Notice>
        ) : !orders ? (
          <p role="status">Loading your orders…</p>
        ) : !orders.length ? (
          <EmptyState title="No orders yet" action={<ButtonLink href="/products">Shop all</ButtonLink>} />
        ) : (
          <ul className="divide-y divide-outline-variant border-y border-outline-variant">
            {orders.map((o) => (
              <li key={o.id}>
                {/* A plain link: this address sets a cookie and redirects. */}
                <a href={o.href} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 hover:bg-surface-container-low">
                  <span>
                    <span className="block font-semibold">
                      {o.firstTitle}
                      {o.itemCount > 1 && ` and ${o.itemCount - 1} more`}
                    </span>
                    <span className="text-sm text-on-surface-variant">
                      {o.orderNumber}, {formatDate(o.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-4">
                    <Badge>{ORDER_LABELS[o.status]}</Badge>
                    <span className="font-semibold">{formatGBP(o.totalPence)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
