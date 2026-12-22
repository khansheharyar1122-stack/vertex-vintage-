"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Loading, OrderBadge, PageHead, Panel } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { cancelUnpaid, collectCash, moveOrder, readOrder, refund, saveTracking, type Result } from "@/lib/actions/admin";
import { formatDate, formatGBP, parsePounds, penceToInput } from "@/lib/format";
import { METHOD_LABELS, ORDER_LABELS, PAYMENT_LABELS } from "@/lib/order-labels";
import type { OrderStatus } from "@/types";

export default function OrderEditor() {
  const params = useParams<{ id: string }>();
  const call = useAdmin();
  const loader = useCallback((token: string) => readOrder(token, params.id), [params.id]);
  const { data: o, error, reload } = useAdminData(loader);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [ship, setShip] = useState({ courier: "", trackingNumber: "", trackingUrl: "" });
  const [editTracking, setEditTracking] = useState(false);
  const [refundInput, setRefundInput] = useState<string | null>(null);

  if (!o) return <Loading error={error} reload={reload} />;
  const order = o;

  async function run(action: () => Promise<Result<unknown>>, done: string) {
    setBusy(true);
    setMessage(null);
    const r = await action();
    await reload();
    setBusy(false);
    setMessage(r.ok ? { tone: "success", text: done } : { tone: "error", text: r.error });
    return r.ok;
  }
  const move = (to: OrderStatus, done: string) => run(() => call(moveOrder, order.id, to), done);

  const left = order.paidPence - order.refundedPence;
  const canSend = order.status === "confirmed" || order.status === "packing";
  const a = order.shippingAddress;
  const cashDue = order.paymentMethod === "cod" && order.paymentStatus === "unpaid" && (order.status === "dispatched" || order.status === "delivered");

  const trackingFields = (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Courier" value={ship.courier} onChange={(e) => setShip({ ...ship, courier: e.target.value })} />
      <Field label="Tracking number (optional)" value={ship.trackingNumber} onChange={(e) => setShip({ ...ship, trackingNumber: e.target.value })} />
      <Field label="Tracking link (optional)" type="url" placeholder="https://" className="sm:col-span-2" value={ship.trackingUrl} onChange={(e) => setShip({ ...ship, trackingUrl: e.target.value })} />
    </div>
  );

  return (
    <>
      <PageHead title={order.orderNumber} back={{ href: "/admin/orders", label: "orders" }}>
        <OrderBadge status={order.status} />
      </PageHead>
      {message && (
        <Notice tone={message.tone} className="mb-4">
          {message.text}
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          {order.status === "pending_payment" && (
            <Panel title="Waiting for payment">
              <p className="mb-4">
                These pieces are held until {order.reservedUntil ? formatDate(order.reservedUntil, true) : "payment"}. They go
                back on sale by themselves if it isn’t paid.
              </p>
              <Button variant="danger" disabled={busy} onClick={() => run(() => call(cancelUnpaid, order.id), "Checked with the payment provider and updated.")}>
                Release now
              </Button>
            </Panel>
          )}

          {canSend && (
            <Panel title="Pack and send">
              {order.status === "confirmed" && (
                <Button variant="secondary" className="mb-5" disabled={busy} onClick={() => move("packing", "Marked as being packed.")}>
                  Mark as being packed
                </Button>
              )}
              {trackingFields}
              <Button className="mt-4" disabled={busy || !ship.courier.trim()} onClick={() => run(() => call(moveOrder, order.id, "dispatched", ship), "Marked as sent.")}>
                Mark as sent
              </Button>
            </Panel>
          )}

          {order.status === "dispatched" && (
            <Panel title="On its way">
              {editTracking ? (
                <>
                  {trackingFields}
                  <div className="mt-4 flex gap-2">
                    <Button disabled={busy} onClick={async () => (await run(() => call(saveTracking, order.id, ship), "Tracking updated.")) && setEditTracking(false)}>
                      Save tracking
                    </Button>
                    <Button variant="secondary" onClick={() => setEditTracking(false)}>
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mb-4">
                    {order.fulfilment.courier}
                    {order.fulfilment.trackingNumber && `, ${order.fulfilment.trackingNumber}`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => move("delivered", "Marked as delivered.")}>
                      Mark as delivered
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        const { courier, trackingNumber, trackingUrl } = order.fulfilment;
                        setShip({ courier, trackingNumber, trackingUrl });
                        setEditTracking(true);
                      }}
                    >
                      Edit tracking
                    </Button>
                  </div>
                </>
              )}
            </Panel>
          )}

          <Panel title="Pieces">
            <ul className="divide-y divide-outline-variant">
              {order.items.map((i) => (
                <li key={i.productId}>
                  <Link href={`/admin/products/${i.productId}`} className="flex items-center gap-4 py-3 hover:underline">
                    <span className="relative h-20 w-16 flex-shrink-0 bg-surface-container">
                      {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{i.title}</span>
                      <span className="text-sm text-on-surface-variant">
                        {i.sku}, size {i.sizeLabel}
                      </span>
                    </span>
                    <span className="font-semibold">{formatGBP(i.pricePence)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="History">
            <ol className="space-y-2 text-sm">
              {[...order.events].reverse().map((e, i) => (
                <li key={i} className="grid grid-cols-[9.5rem_1fr] gap-3">
                  <span className="text-on-surface-variant">{formatDate(e.at, true)}</span>
                  <span>
                    {EVENT_LABELS[e.type] ?? ORDER_LABELS[e.type as OrderStatus] ?? e.type}
                    {e.note && <span className="text-on-surface-variant">. {e.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel title="Customer">
            <p className="font-semibold">{order.customer.name}</p>
            <p>
              <a href={`mailto:${order.customer.email}`} className="text-link break-all">
                {order.customer.email}
              </a>
            </p>
            <p>
              <a href={`tel:${order.customer.phone}`} className="text-link">
                {order.customer.phone}
              </a>
            </p>
            <address className="mt-4 select-all not-italic">
              {[order.customer.name, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).map((x, i) => (
                <span key={i} className="block">
                  {x}
                </span>
              ))}
            </address>
            <p className="mt-4 text-sm text-on-surface-variant">
              {order.shippingMethod.name}
              {order.shippingMethod.estimate && `, ${order.shippingMethod.estimate}`}
            </p>
          </Panel>

          <Panel title="Payment">
            <dl className="space-y-1">
              {[
                ["Subtotal", formatGBP(order.subtotalPence)],
                ...(order.discountPence ? [[`Discount (${order.couponCode})`, `−${formatGBP(order.discountPence)}`]] : []),
                ["Delivery", formatGBP(order.shippingPence)],
                ["Total", formatGBP(order.totalPence)],
                [METHOD_LABELS[order.paymentMethod], PAYMENT_LABELS[order.paymentStatus]],
                ...(order.refundedPence ? [["Refunded", formatGBP(order.refundedPence)]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-on-surface-variant">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {order.paymentRef && order.paymentRef !== "cash" && (
              <p className="mt-3 break-all text-sm text-on-surface-variant">Provider reference: {order.paymentRef}</p>
            )}
            {cashDue && (
              <Button className="mt-4" fullWidth disabled={busy} onClick={() => run(() => call(collectCash, order.id), "Cash recorded.")}>
                Cash received, {formatGBP(order.totalPence)}
              </Button>
            )}
            {left > 0 &&
              (refundInput === null ? (
                <Button variant="secondary" fullWidth className="mt-4" onClick={() => setRefundInput(penceToInput(left))}>
                  Refund
                </Button>
              ) : (
                <form
                  className="mt-4 flex flex-col gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const pence = parsePounds(refundInput);
                    if (!pence) return setMessage({ tone: "error", text: "Enter the refund in pounds, like 20 or 20.50." });
                    if (await run(() => call(refund, order.id, pence), `Refunded ${formatGBP(pence)}.`)) setRefundInput(null);
                  }}
                >
                  <Field label="Amount to refund (£)" inputMode="decimal" value={refundInput} onChange={(e) => setRefundInput(e.target.value)} hint={order.paymentMethod === "cod" ? "This only records it. Send the money yourself." : `Up to ${formatGBP(left)}. Goes back to the customer straight away.`} />
                  <div className="flex gap-2">
                    <Button type="submit" variant="danger" disabled={busy}>
                      {order.paymentMethod === "cod" ? "Record refund" : "Send refund"}
                    </Button>
                    <Button variant="secondary" onClick={() => setRefundInput(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ))}
          </Panel>

          {(canSend || order.status === "dispatched" || order.status === "delivered") && (
            <Panel title="Something’s changed">
              {canSend ? (
                <>
                  <p className="mb-3 text-sm text-on-surface-variant">
                    Cancelling puts the pieces back on sale and emails the customer.
                    {left > 0 && " You’ll need to send the refund as well."}
                  </p>
                  <Button variant="danger" disabled={busy} onClick={() => window.confirm("Cancel this order?") && move("cancelled", left > 0 ? "Cancelled. Now send the refund." : "Cancelled.")}>
                    Cancel order
                  </Button>
                </>
              ) : (
                <>
                  <p className="mb-3 text-sm text-on-surface-variant">
                    Use this when the pieces are back with you. They become drafts, so you can check them before
                    selling again.
                  </p>
                  <Button variant="secondary" disabled={busy} onClick={() => window.confirm("Have the pieces come back to you?") && move("returned", left > 0 ? "Marked as returned. Now send the refund." : "Marked as returned.")}>
                    Mark as returned
                  </Button>
                </>
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

const EVENT_LABELS: Record<string, string> = {
  created: "Order started",
  paid: "Paid",
  tracking: "Tracking changed",
  refunded: "Refund",
  refund_needed: "Refund needed",
  email_sent: "Email sent",
  email_skipped: "Email not sent",
  email_failed: "Email failed",
};
