import { NextResponse, type NextRequest } from "next/server";
import { completePayment, finishPayPal } from "@/lib/orders/service";
import { OrderError } from "@/lib/orders/store";
import { isPayPalConfigured, paymentFromCapture, verifyPayPalWebhook } from "@/lib/payments/paypal";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isPayPalConfigured()) return new NextResponse("Not configured", { status: 503 });
  const body = await req.text();
  try {
    if (!(await verifyPayPalWebhook(body, req.headers)))
      return new NextResponse("Bad signature", { status: 400 });

    const event = JSON.parse(body);
    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const payment = paymentFromCapture(event.resource);
      if (event.resource.custom_id && payment) await completePayment(event.resource.custom_id, payment);
    } else if (event.event_type === "CHECKOUT.ORDER.APPROVED") {
      // Covers a buyer who approved but never made it back to the site.
      const orderId = event.resource.purchase_units?.[0]?.custom_id;
      if (orderId) await finishPayPal(orderId);
    }
  } catch (err) {
    // An order that has already moved on needs no retry.
    if (err instanceof OrderError) return NextResponse.json({ received: true });
    console.error("[paypal] webhook failed:", err);
    return new NextResponse("Failed", { status: 500 });
  }
  return NextResponse.json({ received: true });
}
