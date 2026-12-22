import { NextResponse, type NextRequest } from "next/server";
import { finishPayPal } from "@/lib/orders/service";
import { OrderError } from "@/lib/orders/store";
import { verifyOrderToken } from "@/lib/orders/tokens";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const id = q.get("order") ?? "";
  if (!verifyOrderToken(id, q.get("t")))
    return NextResponse.redirect(`${SITE_URL}/checkout?payment=failed`, 303);
  try {
    if ((await finishPayPal(id)) === "declined")
      return NextResponse.redirect(`${SITE_URL}/checkout?payment=failed`, 303);
  } catch (err) {
    if (err instanceof OrderError && err.code === "unavailable")
      return NextResponse.redirect(`${SITE_URL}/checkout?payment=expired`, 303);
    // Unknown result. The order page shows its true state and PayPal's webhook
    // or the lapsed-hold check will finish it.
    console.error("[paypal] capture on return failed:", err);
  }
  return NextResponse.redirect(`${SITE_URL}/api/orders/${id}/access?t=${q.get("t")}`, 303);
}
