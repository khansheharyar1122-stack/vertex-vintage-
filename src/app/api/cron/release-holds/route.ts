import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { releaseLapsedOrders } from "@/lib/orders/service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Tidies up lapsed holds. Not needed for correctness: checkout reclaims them
 * on demand. This keeps the admin's figures honest. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted))
    return new NextResponse("Unauthorised", { status: 401 });
  if (!isFirebaseAdminConfigured) return new NextResponse("Not configured", { status: 503 });
  return NextResponse.json({ released: await releaseLapsedOrders() });
}
