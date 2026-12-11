import { NextResponse } from "next/server";
import { getPublicBookingCatalog } from "@/lib/booking/catalog-cache";

export async function GET() {
  try {
    const catalog = await getPublicBookingCatalog();
    if (!catalog.dbReady) {
      return NextResponse.json(catalog, { status: 503 });
    }
    return NextResponse.json(catalog, {
      headers: {
        "Cache-Control": "private, max-age=15, stale-while-revalidate=30",
      },
    });
  } catch (err) {
    console.error("Booking catalog GET error:", err);
    return NextResponse.json(
      {
        dbReady: false,
        publicBookingEnabled: false,
        timeZone: "America/New_York",
        settings: null,
        categories: [],
        services: [],
        staff: [],
        error: "Unable to load booking catalog.",
      },
      { status: 500 }
    );
  }
}
