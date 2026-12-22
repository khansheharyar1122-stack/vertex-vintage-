"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Loading, OrderBadge, PageHead } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { findOrders, listOrders } from "@/lib/actions/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { METHOD_LABELS, PAYMENT_LABELS } from "@/lib/order-labels";
import type { Order } from "@/types";

const LIVE = ["confirmed", "packing", "dispatched", "delivered"];
const VIEWS: Record<string, { label: string; test: (o: Order) => boolean }> = {
  "": { label: "All orders", test: (o) => o.status !== "expired" },
  pack: { label: "To pack and send", test: (o) => o.status === "confirmed" || o.status === "packing" },
  way: { label: "On the way", test: (o) => o.status === "dispatched" },
  done: { label: "Delivered", test: (o) => o.status === "delivered" },
  refund: { label: "Refunds due", test: (o) => o.paymentStatus === "refund_pending" },
  dispute: { label: "Payment disputes", test: (o) => Boolean(o.dispute) },
  email: { label: "Emails that didn’t send", test: (o) => Boolean(o.emailFailed) },
  cash: { label: "Cash to collect", test: (o) => o.paymentMethod === "cod" && o.paymentStatus === "unpaid" && LIVE.includes(o.status) },
  unpaid: { label: "Waiting for payment", test: (o) => o.status === "pending_payment" },
  closed: { label: "Cancelled, returned or expired", test: (o) => ["cancelled", "returned", "expired"].includes(o.status) },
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

  return (
    <>
      <PageHead title="Orders" />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_260px]">
        <input type="search" aria-label="Search orders" placeholder="Order, name, email, postcode or VTX" value={q} onChange={(e) => { setQ(e.target.value); setOlder(null); }} className="field" />
        <select aria-label="Show" value={view} onChange={(e) => { setView(e.target.value); setOlder(null); }} className="field min-h-[50px]">
          {Object.entries(VIEWS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </div>
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : !shown.length ? (
        <div className="py-10 text-on-surface-variant">
          <p>{data.length ? "No orders match." : "No orders yet."}</p>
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
        <ul className="divide-y divide-outline-variant border-y border-outline-variant">
          {shown.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="block py-3 hover:bg-surface-container-low">
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{o.orderNumber}</span>
                  <OrderBadge status={o.status} />
                </span>
                <span className="mt-1 flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {o.customer.name}, {o.items.length} {o.items.length === 1 ? "piece" : "pieces"}
                  </span>
                  <span className="font-semibold">{formatGBP(o.totalPence)}</span>
                </span>
                <span className="text-sm text-on-surface-variant">
                  {formatDate(o.createdAt, true)}. {METHOD_LABELS[o.paymentMethod]}, {PAYMENT_LABELS[o.paymentStatus].toLowerCase()}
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
