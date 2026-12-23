"use client";

import Link from "next/link";
import clsx from "clsx";
import { useAdminData } from "@/components/admin/AdminShell";
import { SalesChart } from "@/components/admin/SalesChart";
import { SetupGuide } from "@/components/admin/SetupGuide";
import { Loading, OrderBadge, PageHead, Panel, STOCK_LABELS } from "@/components/admin/ui";
import { ButtonLink } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { getDashboard } from "@/lib/actions/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { STOCK_STATUSES } from "@/types";

const day = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default function AdminHome() {
  const { data: d, error, reload } = useAdminData(getDashboard);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
  const head = (
    <PageHead title="Home" note={today}>
      <span className="flex flex-wrap gap-2">
      <ButtonLink href="/admin/homepage" variant="secondary">
        <Icon name="layout" size={18} /> Edit homepage
      </ButtonLink>
      <ButtonLink href="/admin/products/new">
        <Icon name="add" size={18} /> Add a product
      </ButtonLink>
      </span>
    </PageHead>
  );
  if (!d)
    return (
      <>
        {head}
        <Loading error={error} reload={reload} />
      </>
    );

  const settingUp = d.setup.some((s) => !s.done && s.required);
  const jobs = [
    { href: "/admin/orders?view=pack", label: "Orders to pack and send", value: d.toPack, on: d.toPack > 0 },
    { href: "/admin/orders?view=refund", label: "Refunds to send", value: d.refundsDue, on: d.refundsDue > 0 },
    { href: "/admin/orders?view=dispute", label: "Payment disputes", value: d.disputes, on: d.disputes > 0 },
    { href: "/admin/orders?view=email", label: "Emails that didn’t send", value: d.emailsFailed, on: d.emailsFailed > 0 },
    { href: "/admin/orders?view=cash", label: "Cash to collect", value: formatGBP(d.cashDuePence), on: d.cashDuePence > 0 },
    { href: "/admin/orders?view=way", label: "On the way", value: d.onTheWay, on: d.onTheWay > 0 },
    { href: "/admin/orders?view=unpaid", label: "Waiting for payment", value: d.awaitingPayment, on: d.awaitingPayment > 0 },
    { href: "/admin/reviews", label: "Reviews to check", value: d.reviewsWaiting, on: d.reviewsWaiting > 0 },
    { href: "/admin/products?view=draft", label: "Drafts to finish", value: d.stock.draft, on: d.stock.draft > 0 },
  ].filter((j) => j.on);

  return (
    <>
      {head}
      <div className="grid gap-5">
        {settingUp && <SetupGuide setup={d.setup} />}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          <Stat href="/admin/reports" label="Money in, 30 days" value={formatGBP(d.last30.netPence)} note="After refunds" />
          <Stat href="/admin/reports" label="Paid orders, 30 days" value={d.last30.orders} note={d.last30.orders ? `${formatGBP(Math.round(d.last30.netPence / d.last30.orders))} each on average` : "None yet"} />
          <Stat href="/admin/orders?view=pack" label="To pack and send" value={d.toPack} note={d.toPack ? "Open orders" : "You’re up to date"} strong={d.toPack > 0} />
          <Stat href="/admin/products?view=available" label="On sale now" value={d.stock.available} note={d.stock.draft ? `${d.stock.draft} in drafts` : "Pieces on the shop"} />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          <Panel title="Sales" note="Money in each day, after refunds" action={<PanelLink href="/admin/reports">All sales</PanelLink>}>
            {d.last30.orders ? (
              <SalesChart bars={d.daily.map((x) => ({ label: day(x.date), pence: x.pence }))} />
            ) : (
              <p className="flex h-48 items-center justify-center rounded-sm bg-surface-container-low px-6 text-center text-on-surface-variant">
                Your first sale will show here.
              </p>
            )}
          </Panel>
          <Panel title="To do">
            {jobs.length ? (
              <ul className="-my-1">
                {jobs.map((j) => (
                  <li key={j.href} className="border-b border-outline-variant last:border-0">
                    <Link href={j.href} className="flex min-h-12 items-center justify-between gap-4 hover:underline">
                      {j.label}
                      <span className="font-display text-lg font-semibold tabular-nums">{j.value}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex h-48 flex-col items-center justify-center gap-3 text-center text-on-surface-variant">
                <Icon name="check" size={32} className="text-accent" />
                Nothing is waiting on you.
              </p>
            )}
          </Panel>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          <Panel title="Latest orders" action={<PanelLink href="/admin/orders">All orders</PanelLink>}>
            {d.recent.length ? (
              <ul className="-my-3 divide-y divide-outline-variant">
                {d.recent.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3.5 hover:underline">
                      <span>
                        <span className="font-semibold">{o.orderNumber}</span>
                        <span className="block text-sm text-on-surface-variant">{formatDate(o.createdAt, true)}</span>
                      </span>
                      <span className="flex items-center gap-4">
                        <OrderBadge status={o.status} />
                        <span className="min-w-16 text-right font-semibold tabular-nums">{formatGBP(o.totalPence)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-on-surface-variant">Orders appear here as soon as someone buys.</p>
            )}
          </Panel>
          <Panel title="Stock" action={<PanelLink href="/admin/products">All products</PanelLink>}>
            <ul className="-my-1">
              {[["draft", "Drafts"] as const, ...STOCK_STATUSES.map((s) => [s, STOCK_LABELS[s]] as const)].map(([k, label]) => (
                <li key={k} className="border-b border-outline-variant last:border-0">
                  <Link href={`/admin/products?view=${k}`} className="flex min-h-11 items-center justify-between gap-4 hover:underline">
                    {label}
                    <span className={clsx("tabular-nums", d.stock[k] ? "font-semibold" : "text-on-surface-variant")}>{d.stock[k]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        {!settingUp && d.setup.some((s) => !s.done) && <SetupGuide setup={d.setup} />}
      </div>
    </>
  );
}

function Stat({ href, label, value, note, strong }: { href: string; label: string; value: React.ReactNode; note: string; strong?: boolean }) {
  return (
    <Link href={href} className={clsx("flex flex-col rounded border p-4 transition-colors lg:p-5", strong ? "border-accent bg-accent text-on-accent" : "border-outline-variant bg-surface-container-lowest hover:border-on-surface")}>
      <span className="text-sm">{label}</span>
      <span className="mt-3 font-display text-2xl font-semibold tabular-nums lg:text-3xl">{value}</span>
      <span className={clsx("mt-1 text-sm", !strong && "text-on-surface-variant")}>{note}</span>
    </Link>
  );
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-link whitespace-nowrap text-sm">
      {children}
    </Link>
  );
}
