import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security";

const waitlistSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(140),
  serviceIds: z.array(z.string().min(1)).min(1),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timePreference: z.enum(["Morning", "Afternoon", "Evening", "Any"]).default("Any"),
  preferredStaffId: z.string().nullable().optional(),
  notes: z.string().max(600).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit("booking-waitlist", ip, 6, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many waitlist requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: "Waitlist is temporarily unavailable. Please call the salon." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = waitlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check your waitlist details." }, { status: 400 });
    }

    const location = await prisma.location.findFirst({
      where: { isActive: true, isPrimary: true },
    });
    if (!location) {
      return NextResponse.json({ error: "Salon location not found." }, { status: 404 });
    }

    let customer = await prisma.customer.findFirst({
      where: {
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
      },
    });
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          email: parsed.data.email.toLowerCase(),
        },
      });
    }

    const entry = await prisma.waitlistEntry.create({
      data: {
        locationId: location.id,
        customerId: customer.id,
        preferredStaff: parsed.data.preferredStaffId ?? null,
        serviceIdsJson: JSON.stringify(parsed.data.serviceIds),
        preferredDate: parsed.data.preferredDate,
        timePreference: parsed.data.timePreference,
        notes: parsed.data.notes ?? null,
      },
    });

    await prisma.notification.create({
      data: {
        type: "NEW_WAITLIST",
        title: "New Waitlist Request",
        message: `${customer.fullName} joined the waitlist for ${parsed.data.preferredDate} (${parsed.data.timePreference}).`,
        entityId: entry.id,
      },
    });

    return NextResponse.json({ ok: true, id: entry.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save waitlist entry." }, { status: 500 });
  }
}
