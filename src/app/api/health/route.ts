import { NextResponse } from "next/server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

/** For an uptime monitor: 200 when the server can read the database, else 503. */
export async function GET() {
  try {
    if (!isFirebaseAdminConfigured) throw new Error("not configured");
    await Promise.race([
      getAdminDb().collection("settings").doc("store").get(),
      new Promise((_, no) => setTimeout(() => no(new Error("timed out")), 5_000)),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[health] check failed:", err);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
