import { NextResponse, type NextRequest } from "next/server";
import { alertShop } from "@/lib/email";
import { completePayment, finishPayPal, settleReview } from "@/lib/orders/service";
import { OrderError, findOrderByPaymentRef, recordDispute, recordRefund } from "@/lib/orders/store";
import { isPayPalConfigured, paymentFromCapture, refundFromEvent, verifyPayPalWebhook } from "@/lib/payments/paypal";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isPayPalConfigured()) return new NextResponse("Not configured", { status: 503 });
  const body = await req.text();
  try {
    if (!(await verifyPayPalWebhook(body, req.headers)))
      return new NextResponse("Bad signature", { status: 400 });

    const event = JSON.parse(body);
    const resource = event.resource;
    switch (event.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED": {
        const payment = paymentFromCapture(resource);
        if (resource.custom_id && payment) await completePayment(resource.custom_id, payment);
        break;
      }
      case "PAYMENT.CAPTURE.PENDING":
      case "PAYMENT.CAPTURE.DENIED":
      case "PAYMENT.CAPTURE.DECLINED":
        // Events can arrive late or out of order, so ask PayPal where it stands.
        if (resource.custom_id) await settleReview(resource.custom_id);
        break;
      case "CHECKOUT.ORDER.APPROVED": {
        // Covers a buyer who approved but never made it back to the site.
        const orderId = resource.purchase_units?.[0]?.custom_id;
        if (orderId) await finishPayPal(orderId);
        break;
      }
      case "PAYMENT.CAPTURE.REFUNDED":
      case "PAYMENT.CAPTURE.REVERSED": {
        const refund = refundFromEvent(resource);
        const order = refund && (await findOrderByPaymentRef(refund.ref));
        if (!order) break;
        if (refund.totalPence) await recordRefund(order.id, refund.totalPence, "Refund confirmed by PayPal");
        else await alertShop(order, "PayPal sent money back but didn't say how much. Check the payment in PayPal.");
        break;
      }
      case "CUSTOMER.DISPUTE.CREATED":
      case "CUSTOMER.DISPUTE.RESOLVED": {
        const open = event.event_type === "CUSTOMER.DISPUTE.CREATED";
        const ref = resource.disputed_transactions?.[0]?.seller_transaction_id;
        const order = ref && (await findOrderByPaymentRef(ref));
        if (!order) break;
        const why = String(resource.reason ?? "no reason given").toLowerCase().replace(/_/g, " ");
        const note = open
          ? `PayPal dispute opened: ${why}`
          : `PayPal dispute closed: ${String(resource.dispute_outcome?.outcome_code ?? "see PayPal").toLowerCase().replace(/_/g, " ")}`;
        if (await recordDispute(order.id, open ? why : null, note)) await alertShop(order, `${note}. Deal with it in PayPal.`);
        break;
      }
    }
  } catch (err) {
    // An order that has already moved on needs no retry.
    if (err instanceof OrderError) return NextResponse.json({ received: true });
    console.error("[paypal] webhook failed:", err);
    return new NextResponse("Failed", { status: 500 });
  }
  return NextResponse.json({ received: true });
}
