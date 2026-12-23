"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Blank, Loading, OrderBadge, PageHead, SearchBox, Tabs } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { findOrders, listOrders } from "@/lib/actions/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { METHOD_LABELS, PAYMENT_LABELS } from "@/lib/order-labels";
import type { Order } from "@/types";

const LIVE = ["confirmed", "packing", "dispatched", "delivered"];
const VIEWS: Record<string, { label: string; test: (o: Order) => boolean }> = {
  "": { label: "All", test: (o) => o.status !== "expired" },
  pack: { label: "To pack and send", test: (o) => o.status === "confirmed" || o.status === "packing" },
  way: { label: "On the way", test: (o) => o.status === "dispatched" },
  done: { label: "Delivered", test: (o) => o.status === "delivered" },
  refund: { label: "Refunds to send", test: (o) => o.paymentStatus === "refund_pending" },
  dispute: { label: "Disputes", test: (o) => Boolean(o.dispute) },
  email: { label: "Emails that didn’t send", test: (o) => Boolean(o.emailFailed) },
  cash: { label: "Cash to collect", test: (o) => o.paymentMethod === "cod" && o.paymentStatus === "unpaid" && LIVE.includes(o.status) },
  unpaid: { label: "Waiting for payment", test: (o) => o.status === "pending_payment" },
  closed: { label: "Closed", test: (o) => ["cancelled", "returned", "expired"].includes(o.status) },
};

function Orders() {
  const { data, error, reload } = useAdminData(listOrders);
  const initial = useSearchParams().get("view") ?? "";
  const [view, setView] = useState(initial in VIEWS ? initial : "");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const call = useAdmin();
  const [older, setOlder] = useState<Order[] | null>(null);
  const canFind = /^vv-[a-z0-9]{8}$|^\S+@\S+$/.test(needle);
  const shown =
    older ??
    data?.filter(
      (o) =>
        VIEWS[view].test(o) &&
        [o.orderNumber, o.customer.name, o.customer.email, o.shippingAddress.postcode, ...o.items.map((i) => `${i.sku} ${i.title}`)]
          .join(" ")
          .toLowerCase()
          .includes(needle)
    ) ?? [];

  // The rarer problems get a tab only while there are some.
  const tabs = Object.entries(VIEWS)
    .map(([value, v]) => ({ value, label: v.label, count: data?.filter(v.test).length }))
    .filter((t) => !["dispute", "email", "cash"].includes(t.value) || t.count || t.value === view);

  return (
    <>
      <PageHead title="Orders" />
      <Tabs label="Show" tabs={tabs} value={view} onChange={(v) => { setView(v); setOlder(null); }} />
      <SearchBox label="Search orders" placeholder="Order, name, email, postcode or VTX" value={q} onChange={(e) => { setQ(e.target.value); setOlder(null); }} />
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : !data.length ? (
        <Blank icon="orders" title="No orders yet">
          When someone buys, their order lands here with their address and what to pack.
        </Blank>
      ) : !shown.length ? (
        <div className="py-10 text-on-surface-variant">
          <p>{needle ? "No orders match." : "Nothing here right now."}</p>
          {data.length >= 500 && !older && (
            <>
              <p className="mt-1">This list has your latest 500 orders. For an older one, enter the full order number or email.</p>
              <Button
                variant="secondary"
                className="mt-4"
                disabled={!canFind}
                onClick={async () => {
                  const r = await call(findOrders, needle);
                  setOlder(r.ok ? r.data : []);
                }}
              >
                Search older orders
              </Button>
            </>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-outline-variant rounded border border-outline-variant bg-surface-container-lowest">
          {shown.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-4 hover:bg-surface-container-low lg:grid-cols-[1.2fr_1.6fr_1.3fr_1fr_5rem] lg:px-6">
                <span>
                  <span className="block font-semibold">{o.orderNumber}</span>
                  <span className="text-sm text-on-surface-variant">{formatDate(o.createdAt, true)}</span>
                </span>
                <span className="justify-self-end lg:order-3 lg:justify-self-start">
                  <OrderBadge status={o.status} />
                </span>
                <span className="min-w-0 lg:order-1">
                  <span className="block truncate">{o.customer.name}</span>
                  <span className="text-sm text-on-surface-variant">
                    {o.items.length} {o.items.length === 1 ? "piece" : "pieces"} to {o.shippingAddress.postcode}
                  </span>
                </span>
                <span className="text-right font-semibold tabular-nums lg:order-4">{formatGBP(o.totalPence)}</span>
                <span className="col-span-2 text-sm text-on-surface-variant lg:order-2 lg:col-span-1">
                  {METHOD_LABELS[o.paymentMethod]}, {PAYMENT_LABELS[o.paymentStatus].toLowerCase()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}
