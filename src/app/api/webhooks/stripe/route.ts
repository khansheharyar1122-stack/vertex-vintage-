import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { alertShop } from "@/lib/email";
import { completePayment, settleOrder } from "@/lib/orders/service";
import { findOrderByPaymentRef, recordDispute, recordRefund } from "@/lib/orders/store";
import { formatDate } from "@/lib/format";
import { isStripeConfigured, paymentFromSession, readStripeEvent } from "@/lib/payments/stripe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) return new NextResponse("Not configured", { status: 503 });
  let event: Stripe.Event;
  try {
    event = readStripeEvent(await req.text(), req.headers.get("stripe-signature") ?? "");
  } catch {
    return new NextResponse("Bad signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const orderId = session.metadata?.orderId;
        const payment = paymentFromSession(session);
        if (orderId && payment) await completePayment(orderId, payment);
        break;
      }
      case "checkout.session.expired": {
        const orderId = event.data.object.metadata?.orderId;
        if (orderId) await settleOrder(orderId, "expired", "Payment wasn't completed in time");
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object;
        const ref =
          typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        const order = ref ? await findOrderByPaymentRef(ref) : null;
        if (order) await recordRefund(order.id, charge.amount_refunded, "Refund confirmed by Stripe");
        break;
      }
      case "charge.dispute.created":
      case "charge.dispute.closed": {
        const d = event.data.object;
        const ref = typeof d.payment_intent === "string" ? d.payment_intent : d.payment_intent?.id;
        const order = ref ? await findOrderByPaymentRef(ref) : null;
        if (!order) break;
        const open = event.type === "charge.dispute.created";
        const why = d.reason.replace(/_/g, " ");
        const due = d.evidence_details?.due_by;
        const note = open
          ? `Stripe dispute opened: ${why}${due ? `, reply by ${formatDate(new Date(due * 1000).toISOString())}` : ""}`
          : `Stripe dispute closed: ${d.status.replace(/_/g, " ")}`;
        if (await recordDispute(order.id, open ? why : null, note)) await alertShop(order, `${note}. Deal with it in Stripe.`);
        break;
      }
    }
  } catch (err) {
    // A 500 makes Stripe retry, and every handler above is safe to repeat.
    console.error(`[stripe] ${event.type} failed:`, err);
    return new NextResponse("Failed", { status: 500 });
  }
  return NextResponse.json({ received: true });
}
