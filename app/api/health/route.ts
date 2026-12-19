import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkDatabaseHealth();
  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate" };

  if (!health.ok) {
    return NextResponse.json(
      { status: "degraded", database: "unavailable" },
      { status: 503, headers }
    );
  }

  return NextResponse.json(
    { status: "ok", database: "ok" },
    { status: 200, headers }
  );
}
