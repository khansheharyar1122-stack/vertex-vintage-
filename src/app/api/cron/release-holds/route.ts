import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { resendEmails } from "@/lib/email";
import { releaseLapsedOrders } from "@/lib/orders/service";
import { listFailedEmails } from "@/lib/orders/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Tries failed emails again and tidies up lapsed holds. The holds are not
 * needed for correctness: checkout reclaims them on demand. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted))
    return new NextResponse("Unauthorised", { status: 401 });
  if (!isFirebaseAdminConfigured) return new NextResponse("Not configured", { status: 503 });
  const released = await releaseLapsedOrders();
  let emailsSent = 0;
  for (const order of await listFailedEmails()) if (await resendEmails(order)) emailsSent++;
  return NextResponse.json({ released, emailsSent });
}
