import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { BookingError, getAppointmentByToken } from "@/lib/booking/booking-service";
import { generateAppointmentIcs } from "@/lib/booking/ics";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET(request: Request) {
  const limit = checkRateLimit("booking-ics", getClientIp(request), 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ error: "Missing token." }, { status: 400 });

  try {
    const appt = await getAppointmentByToken(token);
    const serviceNames = appt.items.map((i) => i.serviceNameSnap).join(", ");
    const safeRef = appt.publicRef.replace(/[^A-Za-z0-9_-]/g, "") || "appointment";
    const ics = generateAppointmentIcs({
      publicRef: safeRef,
      startAt: appt.startAt,
      endAt: appt.endAt,
      summary: `Triza’s Beauty Salon — ${serviceNames}`,
      description: `Booking Reference: ${safeRef}\nServices: ${serviceNames}\nPhone: ${appt.location.primaryPhone}`,
      location: `${appt.location.street}, ${appt.location.suite}, ${appt.location.city}, ${appt.location.state} ${appt.location.zip}`,
    });

    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="trizas-appointment-${safeRef}.ics"`,
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Unable to generate calendar file." }, { status: 500 });
  }
}
