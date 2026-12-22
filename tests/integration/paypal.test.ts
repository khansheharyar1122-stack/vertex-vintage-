import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Runs the real PayPal, webhook and email code against made-up HTTP replies.
// It shows how we react to PayPal, not that PayPal accepts what we send.
process.env.PAYPAL_CLIENT_ID = "id";
process.env.PAYPAL_CLIENT_SECRET = "secret";
process.env.PAYPAL_WEBHOOK_ID = "hook";
process.env.RESEND_API_KEY = "re_test";
process.env.EMAIL_FROM = "Shop <shop@example.com>";

import { POST } from "@/app/api/webhooks/paypal/route";
import { getAdminDb } from "@/lib/firebase/admin";
import { resendEmails } from "@/lib/email";
import { cancelOrder, finishPayPal, refundOrder, releaseLapsedOrders, startCheckout } from "@/lib/orders/service";
import { advanceOrder, getOrder, listFailedEmails } from "@/lib/orders/store";
import { addProduct, lapse, order, product, wipe } from "./helpers";

type Reply = { status?: number; body: unknown };
let capture: string; // The capture status PayPal reports.
let replies: Record<string, () => Reply>;
let calls: { url: string; body: string; headers: Record<string, string> }[];
let mails: { subject: string; html: string; to: string[] }[];
let mailStatus: number;
let signature: string;

const paypalOrder = () => ({
  id: "PP1",
  links: [{ rel: "payer-action", href: "https://paypal.test/pay" }],
  purchase_units: [{ payments: { captures: [{ id: "CAP1", status: capture, amount: { currency_code: "GBP", value: "34.00" } }] } }],
});

const realFetch = globalThis.fetch;
beforeEach(async () => {
  capture = "COMPLETED";
  signature = "SUCCESS";
  replies = {};
  calls = [];
  mails = [];
  mailStatus = 200;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("resend.com")) {
      if (mailStatus === 200) mails.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: mailStatus });
    }
    if (!url.includes("paypal.com")) return realFetch(input, init);
    calls.push({ url, body: String(init?.body), headers: init?.headers as Record<string, string> });
    if (url.endsWith("/token")) return Response.json({ access_token: "t", expires_in: 3600 });
    if (url.endsWith("verify-webhook-signature")) return Response.json({ verification_status: signature });
    const special = Object.keys(replies).find((k) => url.endsWith(k));
    const r = special ? replies[special]() : { body: paypalOrder() };
    return Response.json(r.body, { status: r.status ?? 200 });
  });
  await wipe();
  await addProduct("a");
});
afterEach(() => vi.unstubAllGlobals());

const start = async () => (await startCheckout(order(["a"], { paymentMethod: "paypal" }))).order;
const hook = (event_type: string, resource: object) =>
  POST(
    new NextRequest("https://shop.test/api/webhooks/paypal", {
      method: "POST",
      headers: { "paypal-transmission-sig": "s", "paypal-transmission-id": "i" },
      body: JSON.stringify({ event_type, resource }),
    })
  );
const refundEvent = (total: string) => ({
  links: [{ rel: "up", href: "https://api-m.paypal.com/v2/payments/captures/CAP1" }],
  seller_payable_breakdown: { total_refunded_amount: { currency_code: "GBP", value: total } },
});

describe("a payment PayPal is reviewing", () => {
  it("keeps the piece on hold and says so, then confirms when it completes", async () => {
    const o = await start();
    capture = "PENDING";
    expect(await finishPayPal(o.id)).toBe("in_review");
    const held = (await getOrder(o.id))!;
    expect(held).toMatchObject({ status: "pending_payment", paymentStatus: "in_review" });
    expect(Date.parse(held.reservedUntil!)).toBeGreaterThan(Date.now() + 23 * 3_600_000);
    expect((await product("a")).stockStatus).toBe("reserved");
    await expect(startCheckout(order(["a"]))).rejects.toMatchObject({ code: "unavailable" });
    expect(mails.map((m) => m.subject)).toEqual([expect.stringMatching(/checking your payment/)]);

    capture = "COMPLETED";
    const r = await hook("PAYMENT.CAPTURE.COMPLETED", { ...paypalOrder().purchase_units[0].payments.captures[0], custom_id: o.id });
    expect(r.status).toBe(200);
    expect(await getOrder(o.id)).toMatchObject({ status: "confirmed", paymentStatus: "paid", paidPence: 3400 });
  });

  it("isn't released when the hold lapses, however often it is checked", async () => {
    const o = await start();
    capture = "PENDING";
    await finishPayPal(o.id);
    for (let i = 0; i < 2; i++) {
      await lapse(o.id);
      await releaseLapsedOrders();
      expect((await getOrder(o.id))!.paymentStatus).toBe("in_review");
      expect((await product("a")).stockStatus).toBe("reserved");
    }
    expect(mails).toHaveLength(1);
  });

  it("frees the piece and tells the customer when PayPal says no", async () => {
    const o = await start();
    capture = "PENDING";
    await finishPayPal(o.id);
    capture = "DECLINED";
    await hook("PAYMENT.CAPTURE.DENIED", { custom_id: o.id });
    expect((await getOrder(o.id))!.status).toBe("cancelled");
    expect((await product("a")).stockStatus).toBe("available");
    expect(mails.at(-1)!.subject).toMatch(/not completed/);
  });

  it("ignores a late 'pending' message for a paid order", async () => {
    const o = await start();
    await finishPayPal(o.id);
    await hook("PAYMENT.CAPTURE.PENDING", { custom_id: o.id });
    expect((await getOrder(o.id))!.status).toBe("confirmed");
  });

  it("still releases at once on an outright decline", async () => {
    const o = await start();
    replies["/capture"] = () => ({ status: 422, body: { details: [{ issue: "INSTRUMENT_DECLINED" }] } });
    expect(await finishPayPal(o.id)).toBe("declined");
    expect((await product("a")).stockStatus).toBe("available");
  });
});

describe("PayPal webhooks", () => {
  it("refuses a bad signature", async () => {
    const o = await start();
    signature = "FAILURE";
    const r = await hook("PAYMENT.CAPTURE.COMPLETED", { id: "X", status: "COMPLETED", custom_id: o.id, amount: { currency_code: "GBP", value: "34.00" } });
    expect(r.status).toBe(400);
    expect((await getOrder(o.id))!.status).toBe("pending_payment");
  });

  it("records refunds made in PayPal's own dashboard once", async () => {
    const o = await start();
    await finishPayPal(o.id);
    await hook("PAYMENT.CAPTURE.REFUNDED", refundEvent("10.00"));
    await hook("PAYMENT.CAPTURE.REFUNDED", refundEvent("10.00"));
    expect(await getOrder(o.id)).toMatchObject({ refundedPence: 1000, paymentStatus: "partially_refunded" });
  });

  it("flags a dispute, alerts once, and clears it", async () => {
    const o = await start();
    await finishPayPal(o.id);
    const d = { reason: "MERCHANDISE_OR_SERVICE_NOT_RECEIVED", disputed_transactions: [{ seller_transaction_id: "CAP1" }] };
    await hook("CUSTOMER.DISPUTE.CREATED", d);
    await hook("CUSTOMER.DISPUTE.CREATED", d);
    const flagged = (await getOrder(o.id))!;
    expect(flagged.dispute).toMatch(/not received/);
    expect(flagged.events.filter((e) => e.type === "dispute")).toHaveLength(1);
    await hook("CUSTOMER.DISPUTE.RESOLVED", { ...d, dispute_outcome: { outcome_code: "RESOLVED_SELLER_FAVOUR" } });
    expect((await getOrder(o.id))!.dispute).toBeNull();
  });
});

describe("two refunds at once", () => {
  it("sends one and refuses the other when the amounts differ", async () => {
    const o = await start();
    await finishPayPal(o.id);
    const r = await Promise.allSettled([refundOrder(o.id, 1000), refundOrder(o.id, 1500)]);
    const sent = calls.filter((c) => c.url.endsWith("/refund"));
    const ok = r.filter((x) => x.status === "fulfilled").length;
    // Either one was refused, or they ran one after the other. Never one key for two amounts.
    expect(sent).toHaveLength(ok);
    expect(new Set(sent.map((c) => c.headers["PayPal-Request-Id"])).size).toBe(ok);
    const total = sent.reduce((n, c) => n + Number(JSON.parse(c.body).amount.value) * 100, 0);
    expect((await getOrder(o.id))!.refundedPence).toBe(total);
  });

  it("keeps the same key after a lost reply, and frees the order after a refusal", async () => {
    const o = await start();
    await finishPayPal(o.id);
    replies["/refund"] = () => ({ status: 500, body: {} });
    await expect(refundOrder(o.id, 1000)).rejects.toThrow();
    await expect(refundOrder(o.id, 500)).rejects.toThrow(/still being confirmed/);
    delete replies["/refund"];
    await refundOrder(o.id, 1000);
    const keys = calls.filter((c) => c.url.endsWith("/refund")).map((c) => c.headers["PayPal-Request-Id"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);

    replies["/refund"] = () => ({ status: 422, body: { details: [{ issue: "REFUND_FAILED_INSUFFICIENT_FUNDS" }] } });
    await expect(refundOrder(o.id, 500)).rejects.toThrow();
    delete replies["/refund"];
    await refundOrder(o.id, 700);
    expect((await getOrder(o.id))!.refundedPence).toBe(1700);
  });
});

describe("emails", () => {
  it("puts the cancellation rights and form in the confirmation", async () => {
    const o = await start();
    await finishPayPal(o.id);
    const { html } = mails.find((m) => /confirmed/.test(m.subject))!;
    for (const part of ["Your right to cancel", "14 days", "Cancellation form", "/returns", "/terms", "£34", o.orderNumber])
      expect(html).toContain(part);
  });

  it("remembers a failure so it can be sent later", async () => {
    const o = await start();
    mailStatus = 500;
    await finishPayPal(o.id);
    expect(await getOrder(o.id)).toMatchObject({ status: "confirmed", failedEmails: ["confirmation"] });
    mailStatus = 200;
    const [failed] = await listFailedEmails();
    expect(await resendEmails(failed)).toBe(true);
    expect(mails).toHaveLength(1);
    expect(await listFailedEmails()).toHaveLength(0);
  });

  it("only promises the money that is still to come back", async () => {
    const o = await start();
    await finishPayPal(o.id);
    await refundOrder(o.id, 1000);
    expect(await cancelOrder(o.id)).toEqual({ refundFailed: false });
    expect(mails.at(-1)!.html).toContain("returning your £24 ");
    expect(await getOrder(o.id)).toMatchObject({ status: "cancelled", paymentStatus: "refunded", refundedPence: 3400 });
  });

  it("keeps the order closed and the refund due if the money can't be sent", async () => {
    const o = await start();
    await finishPayPal(o.id);
    replies["/refund"] = () => ({ status: 422, body: {} });
    expect(await cancelOrder(o.id)).toEqual({ refundFailed: true });
    expect(await getOrder(o.id)).toMatchObject({ status: "cancelled", paymentStatus: "refund_pending" });
    await expect(advanceOrder(o.id, "dispatched", { courier: "RM", trackingNumber: "", trackingUrl: "" })).rejects.toThrow();
  });
});

it("remembers which pieces were ordered", async () => {
  const o = await start();
  const found = await getAdminDb().collection("orders").where("productIds", "array-contains", "a").get();
  expect(found.docs.map((d) => d.id)).toEqual([o.id]);
});
