import { NextResponse, type NextRequest } from "next/server";
import { settleOrder } from "@/lib/orders/service";
import { verifyOrderToken } from "@/lib/orders/tokens";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The shopper backed out on the payment page: put the pieces back on sale. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const id = q.get("order") ?? "";
  if (verifyOrderToken(id, q.get("t"))) {
    try {
      const result = await settleOrder(id, "cancelled", "Customer left the payment page");
      if (result === "paid")
        return NextResponse.redirect(`${SITE_URL}/api/orders/${id}/access?t=${q.get("t")}`, 303);
    } catch (err) {
      console.error("[checkout] cancel failed, hold will lapse on its own:", err);
    }
  }
  return NextResponse.redirect(`${SITE_URL}/checkout?payment=cancelled`, 303);
}
