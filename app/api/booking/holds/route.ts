import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { BookingError, createTemporaryHold } from "@/lib/booking/booking-service";
import { emitAvailabilityChanged } from "@/lib/booking/events";
import { checkRateLimit, getClientIp } from "@/lib/security";

const holdSchema = z.object({
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinutes: z.number().int().min(0).max(1439),
  serviceIds: z.array(z.string().min(1)).min(1).max(6),
  preferredStaffId: z.string().nullable().optional(),
  sessionKey: z.string().min(6).max(120),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit("booking-holds", ip, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reservation requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: "Online appointments are temporarily unavailable. Please call the salon." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = holdSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid hold request parameters." }, { status: 400 });
    }

    const result = await createTemporaryHold(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Could not reserve this time slot. Please try another time." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ ok: false }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const holdToken = searchParams.get("holdToken");
  if (!holdToken) {
    return NextResponse.json({ error: "Missing holdToken." }, { status: 400 });
  }

  await prisma.appointmentHold
    .updateMany({ where: { holdToken }, data: { isReleased: true } })
    .catch(() => {});

  emitAvailabilityChanged("hold_released");
  return NextResponse.json({ ok: true });
}
