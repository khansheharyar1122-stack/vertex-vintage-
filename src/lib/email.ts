import "server-only";
import { addOrderEvent, type StoredOrder } from "@/lib/orders/store";
import { orderToken } from "@/lib/orders/tokens";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { formatGBP } from "@/lib/format";

// Transactional email through Resend's REST API. Without RESEND_API_KEY and
// EMAIL_FROM nothing is sent, and the order's timeline says so. A failed email
// never fails an order.

export const isEmailConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function send(to: string, subject: string, html: string, idempotencyKey: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}

function layout(heading: string, paragraphs: string[], order: StoredOrder, details = true): string {
  const link = `${SITE_URL}/api/orders/${order.id}/access?t=${orderToken(order.id)}`;
  const a = order.shippingAddress;
  const row = (l: string, v: string) =>
    `<tr><td style="padding:4px 0">${l}</td><td style="padding:4px 0;text-align:right">${v}</td></tr>`;
  return `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f4f4f1;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;background:#fff">
<div style="background:#000;padding:24px;text-align:center"><img src="${SITE_URL}/brand/logo.png" width="180" alt="${SITE_NAME}"></div>
<div style="padding:28px 24px;font-size:15px;line-height:1.55">
<h1 style="font-size:22px;margin:0 0 12px">${esc(heading)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px">${p}</p>`).join("")}
${
  details
    ? `<table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #ccc;margin-top:8px">
${order.items.map((i) => row(`${esc(i.title)}<br><span style="color:#666">${esc(i.sku)} · ${esc(i.sizeLabel)}</span>`, formatGBP(i.pricePence))).join("")}
${order.discountPence ? row("Discount", `−${formatGBP(order.discountPence)}`) : ""}
${row(`Delivery (${esc(order.shippingMethod.name)})`, order.shippingPence ? formatGBP(order.shippingPence) : "Free")}
${row("<b>Total</b>", `<b>${formatGBP(order.totalPence)}</b>`)}
</table>
<p style="font-size:14px;color:#444">Delivering to: ${[order.customer.name, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).map(esc).join(", ")}</p>`
    : ""
}
<p style="margin:24px 0 0"><a href="${link}" style="background:#000;color:#fff;padding:12px 20px;text-decoration:none">View your order</a></p>
</div></div></body></html>`;
}

async function notify(order: StoredOrder, kind: string, subject: string, html: string) {
  try {
    if (!isEmailConfigured()) {
      await addOrderEvent(order.id, "email_skipped", `${kind}: email isn't set up`);
      return;
    }
    await send(order.customer.email, subject, html, `${order.id}_${kind}`);
    await addOrderEvent(order.id, "email_sent", kind);
  } catch (err) {
    console.error(`[email] ${kind} for ${order.orderNumber} failed:`, err);
    await addOrderEvent(order.id, "email_failed", kind).catch(() => {});
  }
}

export async function notifyConfirmed(order: StoredOrder) {
  const pay =
    order.paymentMethod === "cod"
      ? `You chose cash on delivery. Have ${formatGBP(order.totalPence)} ready when it arrives.`
      : "Your payment has gone through.";
  await notify(
    order,
    "confirmation",
    `Order ${order.orderNumber} confirmed`,
    layout("Your order is confirmed", [`Thanks, ${esc(order.customer.name)}. ${pay} We’ll email you when it’s on its way.`], order)
  );
  const { contactEmail } = await getSettings();
  if (contactEmail && isEmailConfigured())
    await send(
      contactEmail,
      `New order ${order.orderNumber}, ${formatGBP(order.totalPence)}`,
      `<p>${order.items.map((i) => esc(`${i.sku} ${i.title}`)).join("<br>")}</p><p><a href="${SITE_URL}/admin/orders/${order.id}">Open it in the admin</a></p>`,
      `${order.id}_alert`
    ).catch((err) => console.error("[email] shop alert failed:", err));
}

export async function notifyDispatched(order: StoredOrder) {
  const f = order.fulfilment;
  const tracking = f.trackingNumber
    ? ` Your tracking number is ${f.trackingUrl ? `<a href="${esc(f.trackingUrl)}">${esc(f.trackingNumber)}</a>` : esc(f.trackingNumber)}.`
    : "";
  await notify(
    order,
    "dispatch",
    `Order ${order.orderNumber} is on its way`,
    layout("On its way", [`We’ve sent your order with ${esc(f.courier)}.${tracking}`], order)
  );
}

export async function notifyCancelled(order: StoredOrder) {
  await notify(
    order,
    "cancellation",
    `Order ${order.orderNumber} cancelled`,
    layout(
      "Your order was cancelled",
      [
        order.paidPence
          ? `We couldn’t fulfil this order and are returning your ${formatGBP(order.paidPence)} to the way you paid.`
          : "This order has been cancelled. You haven’t been charged.",
      ],
      order,
      false
    )
  );
}

export async function notifyRefunded(order: StoredOrder, amountPence: number) {
  await notify(
    order,
    `refund_${order.refundedPence}`,
    `Refund for order ${order.orderNumber}`,
    layout(
      "Your refund",
      [
        order.paymentMethod === "cod"
          ? `We’ve refunded ${formatGBP(amountPence)}.`
          : `We’ve refunded ${formatGBP(amountPence)} to the way you paid. Banks can take a few working days to show it.`,
      ],
      order,
      false
    )
  );
}
