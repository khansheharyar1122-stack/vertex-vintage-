import { NextResponse, type NextRequest } from "next/server";
import { grantOrderAccess } from "@/lib/orders/cookies";
import { syncStripe } from "@/lib/orders/service";
import { verifyOrderToken } from "@/lib/orders/tokens";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Order links from emails and Stripe land here. The token is swapped for a
 * cookie so it never shows up in analytics, referrers or shared screenshots. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!verifyOrderToken(params.id, req.nextUrl.searchParams.get("t")))
    return NextResponse.redirect(`${SITE_URL}/order-confirmation/unknown`, 303);
  try {
    await syncStripe(params.id);
  } catch (err) {
    // The webhook will still complete it.
    console.error("[orders] could not check Stripe on return:", err);
  }
  grantOrderAccess(params.id);
  return NextResponse.redirect(`${SITE_URL}/order-confirmation/${params.id}`, 303);
}
