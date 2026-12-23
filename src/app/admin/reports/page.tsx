"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminShell";
import { SalesChart, type Bar } from "@/components/admin/SalesChart";
import { Blank, Loading, PageHead, Panel } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { getReport, type ReportRow } from "@/lib/actions/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { METHOD_LABELS } from "@/lib/order-labels";
import type { PaymentMethod } from "@/types";

const ukToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
const daysAgo = (n: number) => new Date(Date.parse(ukToday()) - n * 86_400_000).toISOString().slice(0, 10);
const sum = (rows: ReportRow[], k: keyof ReportRow) => rows.reduce((n, r) => n + Number(r[k]), 0);

/** Days for a month, weeks for a season, months for a year. Empty ones included. */
function bucket(rows: ReportRow[], from: string, to: string): Bar[] {
  const DAY = 86_400_000;
  const days = (Date.parse(to) - Date.parse(from)) / DAY + 1;
  const show = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  const name = (date: string) => {
    if (days > 120) return show(Date.parse(date), { month: "short", year: "numeric" });
    if (days <= 31) return show(Date.parse(date), { day: "numeric", month: "short" });
    const start = Date.parse(from) + Math.floor((Date.parse(date) - Date.parse(from)) / DAY / 7) * 7 * DAY;
    return `Week from ${show(start, { day: "numeric", month: "short" })}`;
  };
  const bars = new Map<string, number>();
  for (let i = 0; i < days; i++) bars.set(name(new Date(Date.parse(from) + i * DAY).toISOString().slice(0, 10)), 0);
  for (const r of rows) bars.set(name(r.date), (bars.get(name(r.date)) ?? 0) + r.paidPence - r.refundedPence);
  return Array.from(bars, ([label, pence]) => ({ label, pence }));
}

export default function ReportsPage() {
  const call = useAdmin();
  const [from, setFrom] = useState(() => daysAgo(29));
  const [to, setTo] = useState(ukToday);
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await call(getReport, from, to);
    if (r.ok) setRows(r.data);
    else {
      setRows(null);
      setError(r.error);
    }
  }, [call, from, to]);
  useEffect(() => {
    if (from && to) load();
  }, [load, from, to]);

  function download() {
    const head = ["Order", "Date", "Paid by", "Pieces", "Subtotal", "Discount", "Delivery", "Paid", "Refunded"];
    const lines = rows!.map((r) =>
      [r.orderNumber, r.date, METHOD_LABELS[r.method as PaymentMethod], r.items, ...[r.subtotalPence, r.discountPence, r.shippingPence, r.paidPence, r.refundedPence].map((p) => (p / 100).toFixed(2))].join(",")
    );
    const url = URL.createObjectURL(new Blob([[head.join(","), ...lines].join("\r\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `vertex-sales-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHead title="Sales">{rows && rows.length > 0 && <Button variant="secondary" onClick={download}>Download CSV</Button>}</PageHead>
      <div className="mb-3 flex flex-wrap gap-2">
        {[["7 days", 6], ["30 days", 29], ["90 days", 89], ["12 months", 364]].map(([label, n]) => (
          <Button key={label} size="sm" variant={from === daysAgo(Number(n)) && to === ukToday() ? "primary" : "secondary"} onClick={() => { setFrom(daysAgo(Number(n))); setTo(ukToday()); }}>
            {label}
          </Button>
        ))}
      </div>
      <div className="mb-6 grid max-w-md grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          From
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="field mt-1 font-normal" />
        </label>
        <label className="text-sm font-semibold">
          To
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="field mt-1 font-normal" />
        </label>
      </div>

      {!rows ? (
        <Loading error={error} reload={load} />
      ) : !rows.length ? (
        <Blank icon="chart" title="No paid orders in this period">
          Choose a longer period above, or check back after your next sale.
        </Blank>
      ) : (
        <div className="grid gap-5">
          <Panel>
            <p className="text-on-surface-variant">Money in, after refunds</p>
            <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{formatGBP(sum(rows, "paidPence") - sum(rows, "refundedPence"))}</p>
            <SalesChart className="mt-8" bars={bucket(rows, from, to)} />
            <dl className="mt-8 grid gap-x-10 sm:grid-cols-2">
              {[
                ["Paid orders", rows.length],
                ["Pieces paid for", sum(rows, "items")],
                ["Pieces, full price", formatGBP(sum(rows, "subtotalPence"))],
                ["Discounts", `−${formatGBP(sum(rows, "discountPence"))}`],
                ["Delivery charged", formatGBP(sum(rows, "shippingPence"))],
                ["Refunds", `−${formatGBP(sum(rows, "refundedPence"))}`],
                ["Average order", formatGBP(Math.round(sum(rows, "paidPence") / rows.length))],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-outline-variant py-2">
                  <dt>{k}</dt>
                  <dd className="font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <div className="overflow-x-auto rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 sm:px-6" role="region" aria-label="Orders table" tabIndex={0}>
            <table className="w-full min-w-[520px] text-left">
              <caption className="sr-only">Paid orders in this period</caption>
              <thead className="border-b border-on-surface text-sm">
                <tr>
                  {["Date", "Order", "Paid by"].map((h) => (
                    <th key={h} className="py-2 pr-4">{h}</th>
                  ))}
                  <th className="py-2 pr-4 text-right">Paid</th>
                  <th className="py-2 text-right">Refunded</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map((r) => (
                  <tr key={r.orderNumber} className="border-b border-outline-variant">
                    <td className="py-2.5 pr-4">{formatDate(r.date)}</td>
                    <td className="py-2.5 pr-4">{r.orderNumber}</td>
                    <td className="py-2.5 pr-4">{METHOD_LABELS[r.method as PaymentMethod]}</td>
                    <td className="py-2.5 pr-4 text-right">{formatGBP(r.paidPence)}</td>
                    <td className="py-2.5 text-right">{r.refundedPence ? formatGBP(r.refundedPence) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-on-surface-variant">Orders are counted on the day they were placed, in UK time. Cash orders count once the cash is recorded.</p>
        </div>
      )}
    </>
  );
}
