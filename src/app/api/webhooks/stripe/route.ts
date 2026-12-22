import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { completePayment, settleOrder } from "@/lib/orders/service";
import { findOrderByPaymentRef, recordRefund } from "@/lib/orders/store";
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
    }
  } catch (err) {
    // A 500 makes Stripe retry, and every handler above is safe to repeat.
    console.error(`[stripe] ${event.type} failed:`, err);
    return new NextResponse("Failed", { status: 500 });
  }
  return NextResponse.json({ received: true });
}
