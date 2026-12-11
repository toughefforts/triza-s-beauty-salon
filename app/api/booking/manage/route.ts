import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth } from "@/lib/db";
import {
  BookingError,
  cancelAppointmentByToken,
  getAppointmentByToken,
  rescheduleAppointmentByToken,
} from "@/lib/booking/booking-service";
import { formatTimeInZone, formatUsDateInZone } from "@/lib/booking/timezone";

export async function GET(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json({ error: "Service temporarily unavailable." }, { status: 503 });
  }

  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ error: "Missing appointment token." }, { status: 400 });

  try {
    const appt = await getAppointmentByToken(token);
    return NextResponse.json({
      publicRef: appt.publicRef,
      status: appt.status,
      dateLabel: formatUsDateInZone(appt.startAt),
      startTimeLabel: formatTimeInZone(appt.startAt),
      endTimeLabel: formatTimeInZone(appt.endAt),
      totalDurationMinutes: appt.totalDurationMinutes,
      totalPriceCents: appt.totalPriceCents,
      customer: appt.customer,
      location: {
        name: appt.location.name,
        street: appt.location.street,
        suite: appt.location.suite,
        city: appt.location.city,
        state: appt.location.state,
        zip: appt.location.zip,
        primaryPhone: appt.location.primaryPhone,
        googleMapsUrl: appt.location.googleMapsUrl,
      },
      items: appt.items.map((item) => ({
        id: item.id,
        serviceId: item.serviceId,
        serviceName: item.serviceNameSnap,
        durationMinutes: item.durationMinSnap,
        priceCents: item.priceCentsSnap,
        staffName: item.staff?.name ?? "Assigned Specialist",
      })),
    });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Unable to load appointment." }, { status: 500 });
  }
}

const rescheduleSchema = z.object({
  token: z.string().min(10),
  newDateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  newStartMinutes: z.number().int().min(0).max(1439),
});

export async function PATCH(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = rescheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reschedule request." }, { status: 400 });
    }
    const result = await rescheduleAppointmentByToken(
      parsed.data.token,
      parsed.data.newDateStr,
      parsed.data.newStartMinutes
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Unable to reschedule appointment." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ error: "Missing appointment token." }, { status: 400 });

  try {
    const result = await cancelAppointmentByToken(token);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Unable to cancel appointment." }, { status: 500 });
  }
}
