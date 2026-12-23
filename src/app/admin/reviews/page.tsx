"use client";

import Link from "next/link";
import { useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Blank, Loading, PageHead, Panel, Select, Tabs, TextArea } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { Stars } from "@/components/Stars";
import { listReviews, moderateReview } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";
import { HIDE_REASONS } from "@/lib/review-rules";
import type { Review } from "@/types";

export default function ReviewsPage() {
  const { data, error, reload } = useAdminData(listReviews);
  const [view, setView] = useState<Review["status"]>("new");
  if (!data) return <Loading error={error} reload={reload} />;
  const count = (s: Review["status"]) => data.filter((r) => r.status === s).length;
  const shown = data.filter((r) => r.status === view);
  return (
    <>
      <PageHead title="Reviews" note="Customers can review an order once you’ve marked it delivered." />
      <Notice className="mb-5">
        Publish the bad ones too, as they are. UK law bans hiding a review because it’s negative. A good reply does more for you than hiding it.
      </Notice>
      <Tabs
        label="Show reviews"
        value={view}
        onChange={(v) => setView(v as Review["status"])}
        tabs={[
          { value: "new", label: "To check", count: count("new") },
          { value: "shown", label: "On the shop", count: count("shown") },
          { value: "hidden", label: "Hidden", count: count("hidden") },
        ]}
      />
      {shown.length ? (
        <ul className="grid gap-4">
          {shown.map((r) => (
            <li key={r.id}>
              <Item review={r} reload={reload} />
            </li>
          ))}
        </ul>
      ) : (
        <Blank icon="star" title={view === "new" ? "Nothing to check" : view === "shown" ? "No reviews on the shop yet" : "Nothing hidden"}>
          {data.length === 0 && "The first one appears here after a customer’s order arrives."}
        </Blank>
      )}
    </>
  );
}

function Item({ review: r, reload }: { review: Review; reload: () => Promise<void> }) {
  const call = useAdmin();
  const [hiding, setHiding] = useState(false);
  const [because, setBecause] = useState("");
  const [reply, setReply] = useState(r.reply);
  const [replying, setReplying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(change: Parameters<typeof moderateReview>[2]) {
    setBusy(true);
    setError(null);
    const res = await call(moderateReview, r.id, change);
    if (res.ok) {
      setHiding(false);
      setReplying(false);
      await reload();
    } else setError(res.error);
    setBusy(false);
  }

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <span className="flex items-center gap-3">
          <span className="text-accent">
            <Stars rating={r.rating} />
          </span>
          <span className="font-semibold">{r.name}</span>
        </span>
        <Link href={`/admin/orders/${r.id}`} className="text-link py-1 text-sm">
          Order {r.orderNumber}
        </Link>
      </div>
      <p className="mt-3 max-w-3xl whitespace-pre-line text-lg [overflow-wrap:anywhere]">{r.text}</p>
      <p className="mt-2 text-sm text-on-surface-variant">
        Bought {r.piece}. Written {formatDate(r.createdAt)}.{r.hiddenBecause && ` Hidden: ${r.hiddenBecause.toLowerCase()}.`}
      </p>
      {r.reply && !replying && (
        <p className="mt-3 border-l-2 border-outline-variant pl-4 text-on-surface-variant">
          <span className="font-semibold text-on-surface">Your reply: </span>
          {r.reply}
        </p>
      )}

      {hiding ? (
        <div className="mt-5 grid max-w-md gap-3">
          <Select label="Why are you hiding it?" hint="The customer can see this on their order page." value={because} onChange={(e) => setBecause(e.target.value)} options={[{ value: "", label: "Choose a reason" }, ...HIDE_REASONS.map((h) => ({ value: h, label: h }))]} />
          <div className="flex gap-2">
            <Button variant="danger" disabled={busy || !because} onClick={() => run({ status: "hidden", because })}>
              Hide review
            </Button>
            <Button variant="secondary" onClick={() => setHiding(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : replying ? (
        <div className="mt-5 grid max-w-xl gap-3">
          <TextArea label="Reply" hint="Everyone can see this. Don’t include order or personal details." maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />
          <div className="flex gap-2">
            <Button disabled={busy} onClick={() => run({ reply })}>
              Save reply
            </Button>
            <Button variant="secondary" onClick={() => setReplying(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          {r.status !== "shown" && (
            <Button disabled={busy} onClick={() => run({ status: "shown" })}>
              Put on the shop
            </Button>
          )}
          <Button variant="secondary" disabled={busy} onClick={() => setReplying(true)}>
            {r.reply ? "Change reply" : "Reply"}
          </Button>
          {r.status !== "hidden" && (
            <Button variant="secondary" disabled={busy} onClick={() => setHiding(true)}>
              Hide
            </Button>
          )}
        </div>
      )}
      {error && (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      )}
    </Panel>
  );
}
