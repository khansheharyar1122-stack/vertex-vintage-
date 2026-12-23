import "server-only";
import { recordEmail, type StoredOrder } from "@/lib/orders/store";
import { orderToken } from "@/lib/orders/tokens";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { formatGBP } from "@/lib/format";
import type { StoreSettings } from "@/types";

// Transactional email through Resend's REST API. Without RESEND_API_KEY and
// EMAIL_FROM nothing is sent, and the order's timeline says so. A failed email
// never fails an order.

export const isEmailConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function post(to: string, subject: string, html: string, idempotencyKey: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw Object.assign(new Error(`Resend answered ${res.status}`), { status: res.status });
}

/** Tries twice. The key stops a second try sending a second email. */
async function send(to: string, subject: string, html: string, idempotencyKey: string) {
  try {
    await post(to, subject, html, idempotencyKey);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status && status < 500 && status !== 429) throw err;
    await new Promise((r) => setTimeout(r, 600));
    await post(to, subject, html, idempotencyKey);
  }
}

const storeDetails = () => getSettings().catch(() => DEFAULT_SETTINGS);

interface Content {
  subject: string;
  heading: string;
  paragraphs: string[];
  /** Show what was bought and where it's going. */
  items?: boolean;
  /** Add the information UK distance-selling rules want in writing. */
  terms?: boolean;
}

function render(c: Content, order: StoredOrder, s: StoreSettings): string {
  const link = `${SITE_URL}/api/orders/${order.id}/access?t=${orderToken(order.id)}`;
  const a = order.shippingAddress;
  const row = (l: string, v: string) =>
    `<tr><td style="padding:4px 0">${l}</td><td style="padding:4px 0;text-align:right">${v}</td></tr>`;
  const para = (p: string) => `<p style="margin:0 0 14px">${p}</p>`;
  const seller = [
    s.legalName || SITE_NAME,
    s.legalAddress.replace(/\s*\n\s*/g, ", "),
    s.companyNumber && `Company number ${s.companyNumber}`,
    s.vatNumber && `VAT number ${s.vatNumber}`,
    s.contactEmail,
    s.contactPhone,
  ]
    .filter(Boolean)
    .map(esc)
    .join("<br>");
  return `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f4f4f1;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;background:#fff">
<div style="background:#000;padding:24px;text-align:center"><img src="${SITE_URL}/brand/logo.png" width="180" alt="${SITE_NAME}"></div>
<div style="padding:28px 24px;font-size:15px;line-height:1.55">
<h1 style="font-size:22px;margin:0 0 12px">${esc(c.heading)}</h1>
${c.paragraphs.map(para).join("")}
${
  c.items
    ? `<table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #ccc;margin-top:8px">
${order.items.map((i) => row(`${esc(i.title)}<br><span style="color:#666">${esc(i.sku)}, size ${esc(i.sizeLabel)}, ${esc(i.condition)} condition</span>`, formatGBP(i.pricePence))).join("")}
${order.discountPence ? row("Discount", `−${formatGBP(order.discountPence)}`) : ""}
${row(`Delivery (${esc([order.shippingMethod.name, order.shippingMethod.estimate].filter(Boolean).join(", "))})`, order.shippingPence ? formatGBP(order.shippingPence) : "Free")}
${row("<b>Total</b>", `<b>${formatGBP(order.totalPence)}</b>`)}
</table>
<p style="font-size:14px;color:#444">Delivering to: ${[order.customer.name, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).map(esc).join(", ")}</p>`
    : ""
}
<p style="margin:24px 0"><a href="${link}" style="background:#000;color:#fff;padding:12px 20px;text-decoration:none">View your order</a></p>
${
  c.terms
    ? `<h2 style="font-size:17px;margin:28px 0 8px">Your right to cancel</h2>
${para("You can cancel for any reason until 14 days after the day your order arrives. If it comes in more than one parcel, the 14 days start from the last one.")}
${para(`To cancel, tell us clearly${s.contactEmail ? ` by emailing ${esc(s.contactEmail)}` : ""}. You can use the form below, but you don’t have to. Send the pieces back within 14 days of telling us. You pay for the return postage.`)}
${para("We’ll refund the pieces and our cheapest standard delivery cost within 14 days of getting them back, or of seeing proof that you’ve sent them, the way you paid. We may reduce the refund if a piece comes back worn or damaged beyond trying it on.")}
${para(`If something is faulty or not as described, you have separate legal rights. See <a href="${SITE_URL}/returns">returns and refunds</a> and our <a href="${SITE_URL}/terms">terms</a>.`)}
<div style="border:1px solid #ccc;padding:14px;font-size:14px"><b>Cancellation form</b><br>To: ${seller}<br><br>I give notice that I cancel my contract of sale of the following goods: order ${esc(order.orderNumber)}<br>Items:<br>Ordered on / received on:<br>Name:<br>Address:<br>Signature (only if sent on paper):<br>Date:</div>`
    : ""
}
<p style="margin:28px 0 0;padding-top:16px;border-top:1px solid #ccc;font-size:13px;color:#555">${seller}</p>
</div></div></body></html>`;
}

/** Works out an email from the order as it stands, so any of them can be sent again. */
function compose(kind: string, order: StoredOrder): Content {
  const n = order.orderNumber;
  const f = order.fulfilment;
  const tracking = f.trackingNumber
    ? ` Your tracking number is ${f.trackingUrl ? `<a href="${esc(f.trackingUrl)}">${esc(f.trackingNumber)}</a>` : esc(f.trackingNumber)}.`
    : "";
  const owed = order.paidPence - order.refundedPence;

  if (kind === "confirmation") {
    const pay =
      order.paymentMethod === "cod"
        ? `You chose cash on delivery. Have ${formatGBP(order.totalPence)} ready when it arrives.`
        : "Your payment has gone through.";
    return {
      subject: `Order ${n} confirmed`,
      heading: "Your order is confirmed",
      paragraphs: [`Thanks, ${esc(order.customer.name)}. ${pay} We’ll email you when it’s on its way.`],
      items: true,
      terms: true,
    };
  }
  if (kind === "in_review")
    return {
      subject: `Order ${n}: PayPal is checking your payment`,
      heading: "PayPal is checking your payment",
      paragraphs: [
        "PayPal is reviewing your payment before it goes through. We’re holding your pieces while it does, and we’ll email you as soon as there’s a decision. Please don’t pay again.",
      ],
      items: true,
    };
  if (kind === "payment_failed")
    return {
      subject: `Order ${n}: payment not completed`,
      heading: "Your payment didn’t go through",
      paragraphs: [
        "PayPal didn’t complete your payment, so we’ve cancelled the order and put the pieces back on sale. If PayPal shows the money as pending, it will release it.",
      ],
    };
  if (kind === "dispatch")
    return {
      subject: `Order ${n} is on its way`,
      heading: "On its way",
      paragraphs: [`We’ve sent your order with ${esc(f.courier)}.${tracking}`, "Once it has arrived, you can leave a review from your order page."],
      items: true,
    };
  if (kind.startsWith("tracking"))
    return {
      subject: `New tracking details for order ${n}`,
      heading: "New tracking details",
      paragraphs: [`Your order is with ${esc(f.courier)}.${tracking} Please use this instead of what we sent before.`],
    };
  if (kind === "returned")
    return {
      subject: `We have your return for order ${n}`,
      heading: "Your return has arrived",
      paragraphs: [
        "Thanks for sending it back.",
        ...(owed > 0 ? ["We’ll check it over and email you when your refund is sent."] : []),
      ],
    };
  if (kind.startsWith("cancellation")) {
    // The amount is fixed when the order is cancelled; by a resend it may be back.
    const pence = Number(kind.split(":")[1] ?? 0);
    return {
      subject: `Order ${n} cancelled`,
      heading: "Your order was cancelled",
      paragraphs: [
        pence
          ? `We’ve cancelled this order and are returning your ${formatGBP(pence)} to the way you paid. Banks can take a few working days to show it.`
          : order.paidPence
            ? "This order has been cancelled."
            : "This order has been cancelled. You haven’t been charged.",
      ],
    };
  }
  // refund:<total so far>:<this refund>
  const pence = Number(kind.split(":")[2]);
  return {
    subject: `Refund for order ${n}`,
    heading: "Your refund",
    paragraphs: [
      order.paymentMethod === "cod"
        ? `We’ve refunded ${formatGBP(pence)}.`
        : `We’ve refunded ${formatGBP(pence)} to the way you paid. Banks can take a few working days to show it.`,
      ...(order.status === "cancelled" ? ["The order has been cancelled, so nothing else will be sent."] : []),
    ],
  };
}

/** Sends one email about an order. Never throws: a lost email mustn't undo an order. */
async function notify(order: StoredOrder, kind: string, key = `${order.id}_${kind}`): Promise<boolean> {
  const name = kind.split(":")[0].replace(/_/g, " ");
  try {
    if (!isEmailConfigured()) {
      await recordEmail(order.id, kind, "skipped", `${name}: email isn't set up`);
      return false;
    }
    const c = compose(kind, order);
    await send(order.customer.email, c.subject, render(c, order, await storeDetails()), key);
    await recordEmail(order.id, kind, "sent", name);
    return true;
  } catch (err) {
    console.error(`[email] ${kind} for ${order.orderNumber} failed:`, err);
    await recordEmail(order.id, kind, "failed", name).catch(() => {});
    return false;
  }
}

export async function notifyConfirmed(order: StoredOrder) {
  await notify(order, "confirmation");
  await alertShop(order, null);
}
export const notifyInReview = (order: StoredOrder) => notify(order, "in_review");
export const notifyPaymentFailed = (order: StoredOrder) => notify(order, "payment_failed");
export const notifyDispatched = (order: StoredOrder) => notify(order, "dispatch");
export const notifyTracking = (order: StoredOrder) => notify(order, `tracking:${Date.now()}`);
export const notifyReturned = (order: StoredOrder) => notify(order, "returned");
export const notifyCancelled = (order: StoredOrder) =>
  notify(order, `cancellation:${order.paidPence - order.refundedPence}`);
export const notifyRefunded = (order: StoredOrder, amountPence: number) =>
  notify(order, `refund:${order.refundedPence}:${amountPence}`);

/** Another go at the emails that failed, or at the confirmation if none did. */
export async function resendEmails(order: StoredOrder): Promise<boolean> {
  const kinds = order.failedEmails?.length ? order.failedEmails : ["confirmation"];
  const results = [];
  for (const kind of kinds) results.push(await notify(order, kind, `${order.id}_${kind}_${Date.now()}`));
  return results.every(Boolean);
}

/** Tells the owner about a new order, or a problem with one. */
export async function alertShop(order: StoredOrder, problem: string | null) {
  if (problem) console.error(`[orders] ${order.orderNumber} needs attention: ${problem}`);
  const { contactEmail } = await storeDetails();
  if (!contactEmail || !isEmailConfigured()) return;
  await send(
    contactEmail,
    problem ? `Order ${order.orderNumber} needs you` : `New order ${order.orderNumber}, ${formatGBP(order.totalPence)}`,
    `<p>${problem ? esc(problem) : order.items.map((i) => esc(`${i.sku} ${i.title}`)).join("<br>")}</p><p><a href="${SITE_URL}/admin/orders/${order.id}">Open it in the admin</a></p>`,
    problem ? `${order.id}_problem_${Date.now()}` : `${order.id}_alert`
  ).catch((err) => console.error("[email] shop alert failed:", err));
}
