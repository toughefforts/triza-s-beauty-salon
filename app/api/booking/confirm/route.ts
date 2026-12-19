import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth } from "@/lib/db";
import { BookingError, confirmBookingFromHold } from "@/lib/booking/booking-service";
import { checkRateLimit, getClientIp } from "@/lib/security";

const confirmSchema = z.object({
  holdToken: z.string().min(10),
  idempotencyKey: z.string().min(8).max(120),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(100),
  phone: z.string().trim().min(7, "Please enter a valid phone number.").max(30),
  email: z.string().trim().email("Please enter a valid email address.").max(140),
  notes: z.string().trim().max(1000).optional(),
  policyAccepted: z.literal(true),
  website: z.string().max(0).optional(), // Honeypot
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit("booking-confirm", ip, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many confirmation attempts. Please wait a moment and try again." },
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
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please check your booking details." },
        { status: 400 }
      );
    }

    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const confirmation = await confirmBookingFromHold({
      holdToken: parsed.data.holdToken,
      idempotencyKey: parsed.data.idempotencyKey,
      customer: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        notes: parsed.data.notes,
      },
      policyAccepted: parsed.data.policyAccepted,
    });

    return NextResponse.json(confirmation, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "We could not complete your booking. Please try again or contact the salon." },
      { status: 500 }
    );
  }
}
