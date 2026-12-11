import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { BookingError, getDateAvailability, getMonthlyAvailability } from "@/lib/booking/booking-service";

export async function GET(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: "Online appointments are temporarily unavailable. Please call the salon." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") ?? "day";
  const serviceIdsRaw = searchParams.get("serviceIds") ?? "";
  const serviceIds = serviceIdsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const preferredStaffId = searchParams.get("staffId") || null;

  if (serviceIds.length === 0) {
    return NextResponse.json({ error: "Please select at least one service." }, { status: 400 });
  }

  try {
    if (mode === "month") {
      const year = Number(searchParams.get("year"));
      const month = Number(searchParams.get("month"));
      if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
        return NextResponse.json({ error: "Invalid year or month." }, { status: 400 });
      }
      const data = await getMonthlyAvailability({ year, month, serviceIds, preferredStaffId });
      return NextResponse.json(data);
    }

    const dateStr = searchParams.get("date") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json({ error: "Invalid date format (YYYY-MM-DD)." }, { status: 400 });
    }

    const data = await getDateAvailability({ dateStr, serviceIds, preferredStaffId });
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to calculate availability right now." },
      { status: 500 }
    );
  }
}
