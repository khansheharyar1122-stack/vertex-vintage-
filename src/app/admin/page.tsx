"use client";

import Link from "next/link";
import { useAdminData } from "@/components/admin/AdminShell";
import { Loading, OrderBadge, PageHead, Panel, STOCK_LABELS } from "@/components/admin/ui";
import { ButtonLink } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { getDashboard } from "@/lib/actions/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { STOCK_STATUSES } from "@/types";

export default function AdminHome() {
  const { data: d, error, reload } = useAdminData(getDashboard);
  if (!d) return <Loading error={error} reload={reload} />;
  const todo = d.setup.filter((s) => !s.done);
  const mustDo = todo.filter((s) => s.required).length;

  return (
    <>
      <PageHead title="Home">
        <ButtonLink href="/admin/products/new">Add a product</ButtonLink>
      </PageHead>

      <div className="grid gap-4 lg:grid-cols-2">
        {todo.length > 0 && (
          <Panel title={mustDo ? `Before you open: ${mustDo} to do` : "Worth doing"} className="lg:col-span-2">
            <ul className="divide-y divide-outline-variant">
              {todo.map((s) => (
                <li key={s.label} className="flex gap-3 py-2.5">
                  <Icon name={s.required ? "error" : "add"} size={20} className={s.required ? "mt-0.5 text-error" : "mt-0.5 text-outline"} />
                  <span>
                    <span className="font-semibold">{s.label}</span>
                    {!s.required && <span className="text-on-surface-variant"> (optional)</span>}
                    <span className="block text-sm text-on-surface-variant">{s.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel title="Needs you">
          <ul>
            <Row href="/admin/orders?view=pack" label="Orders to pack and send" value={d.toPack} />
            <Row href="/admin/orders?view=way" label="On the way" value={d.onTheWay} />
            <Row href="/admin/orders?view=refund" label="Refunds due" value={d.refundsDue} />
            {d.disputes > 0 && <Row href="/admin/orders?view=dispute" label="Payment disputes" value={d.disputes} />}
            {d.emailsFailed > 0 && <Row href="/admin/orders?view=email" label="Emails that didn’t send" value={d.emailsFailed} />}
            <Row href="/admin/orders?view=unpaid" label="Waiting for payment" value={d.awaitingPayment} />
            <Row href="/admin/orders?view=cash" label="Cash still to collect" value={formatGBP(d.cashDuePence)} />
          </ul>
        </Panel>

        <Panel title="Last 30 days">
          <ul>
            <Row href="/admin/reports" label="Money in, after refunds" value={formatGBP(d.last30.netPence)} />
            <Row href="/admin/reports" label="Paid orders" value={d.last30.orders} />
          </ul>
          <h2 className="mb-2 mt-6 font-display text-lg font-bold">Stock</h2>
          <ul>
            <Row href="/admin/products?view=draft" label="Drafts" value={d.stock.draft} />
            {STOCK_STATUSES.map((s) => (
              <Row key={s} href={`/admin/products?view=${s}`} label={STOCK_LABELS[s]} value={d.stock[s]} />
            ))}
          </ul>
        </Panel>

        <Panel title="Latest orders" className="lg:col-span-2">
          {d.recent.length ? (
            <ul className="divide-y divide-outline-variant">
              {d.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:underline">
                    <span>
                      <span className="font-semibold">{o.orderNumber}</span>
                      <span className="ml-3 text-sm text-on-surface-variant">{formatDate(o.createdAt, true)}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <OrderBadge status={o.status} />
                      <span className="font-semibold">{formatGBP(o.totalPence)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-on-surface-variant">No orders yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

function Row({ href, label, value }: { href: string; label: string; value: React.ReactNode }) {
  return (
    <li className="border-b border-outline-variant last:border-0">
      <Link href={href} className="flex min-h-11 items-center justify-between gap-4 hover:underline">
        <span>{label}</span>
        <span className="font-display text-lg font-bold tabular-nums">{value}</span>
      </Link>
    </li>
  );
}
