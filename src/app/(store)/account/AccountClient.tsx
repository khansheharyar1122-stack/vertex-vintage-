"use client";

import type { User } from "firebase/auth";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Badge } from "@/components/Badge";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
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
    <div className="wrap pb-20">
      <PageTitle title="Your orders">
        <p className="break-all">Signed in as {user.email}</p>
        <Button
          variant="secondary"
          className="mt-3"
          onClick={async () => {
            await forgetOrders().catch(() => {});
            await signOutUser();
          }}
        >
          Sign out
        </Button>
      </PageTitle>
      {error ? (
        <Notice tone="error">{error}</Notice>
      ) : !orders ? (
        <p role="status">Loading your orders…</p>
      ) : !orders.length ? (
        <EmptyState title="No orders yet" action={<ButtonLink href="/products">Shop all</ButtonLink>}>
          When you buy something, you can follow it from here.
        </EmptyState>
      ) : (
        <ul className="-mt-8 divide-y divide-outline-variant border-b border-outline-variant lg:-mt-10">
          {orders.map((o) => (
            <li key={o.id}>
              {/* A plain link: this address sets a cookie and redirects. */}
              <a href={o.href} className="group flex items-center gap-4 py-5 sm:gap-6">
                <span className="relative block aspect-[4/5] w-20 flex-shrink-0 overflow-hidden bg-surface-container sm:w-24">
                  {o.image && <Image src={o.image} alt="" fill sizes="96px" className="object-cover" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <span>
                    <span className="block font-display text-lg font-semibold leading-snug group-hover:underline">
                      {o.firstTitle}
                      {o.itemCount > 1 && ` and ${o.itemCount - 1} more`}
                    </span>
                    <span className="mt-0.5 block text-sm text-on-surface-variant">
                      {o.orderNumber}, {formatDate(o.createdAt)}
                      {o.canReview && <span className="mt-1 block font-semibold text-accent">Leave a review</span>}
                    </span>
                  </span>
                  <span className="flex items-center gap-4 sm:gap-6">
                    <Badge>{ORDER_LABELS[o.status]}</Badge>
                    <span className="font-semibold sm:w-20 sm:text-right">{formatGBP(o.totalPence)}</span>
                  </span>
                </span>
                <Icon name="arrow_forward" size={20} className="hidden transition-transform group-hover:translate-x-1 sm:block" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
