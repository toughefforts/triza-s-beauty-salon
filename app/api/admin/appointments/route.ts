import { NextResponse } from "next/server";
import { z } from "zod";
import { AppointmentStatus, BookingSource, PaymentMethod, PaymentStatus } from "@prisma/client";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { BookingError, confirmBookingFromHold, createTemporaryHold } from "@/lib/booking/booking-service";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") as AppointmentStatus | null;
  const search = searchParams.get("q")?.trim();

  const appointments = await prisma.appointment.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { publicRef: { contains: search, mode: "insensitive" } },
              { customer: { fullName: { contains: search, mode: "insensitive" } } },
              { customer: { phone: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      customer: true,
      items: { include: { staff: { select: { id: true, name: true } } } },
      payments: true,
    },
    orderBy: { startAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ appointments });
}

const walkInSchema = z.object({
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinutes: z.number().int().min(0).max(1439),
  serviceIds: z.array(z.string().min(1)).min(1),
  preferredStaffId: z.string().nullable().optional(),
  fullName: z.string().trim().min(2),
  phone: z.string().trim().min(7),
  email: z.string().trim().email(),
  source: z.enum(["WALK_IN", "PHONE", "ADMINISTRATOR"]).default("WALK_IN"),
  notes: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const parsed = walkInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid walk-in booking payload." }, { status: 400 });
    }

    const hold = await createTemporaryHold({
      dateStr: parsed.data.dateStr,
      startMinutes: parsed.data.startMinutes,
      serviceIds: parsed.data.serviceIds,
      preferredStaffId: parsed.data.preferredStaffId,
      sessionKey: `admin:${user.id}`,
    });

    const confirmed = await confirmBookingFromHold({
      holdToken: hold.holdToken,
      idempotencyKey: `admin-${user.id}-${Date.now()}`,
      customer: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        notes: parsed.data.notes,
      },
      policyAccepted: true,
      source: parsed.data.source as BookingSource,
      createdByUserId: user.id,
    });

    return NextResponse.json(confirmed, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Unable to create appointment." }, { status: 500 });
  }
}

const updateApptSchema = z.object({
  appointmentId: z.string().min(1),
  status: z
    .enum([
      "CONFIRMED",
      "CHECKED_IN",
      "IN_PROGRESS",
      "COMPLETED",
      "CANCELLED",
      "NO_SHOW",
    ])
    .optional(),
  paymentStatus: z.enum(["UNPAID", "PAID", "PARTIALLY_PAID", "REFUNDED"]).optional(),
  paymentMethod: z.enum(["PAY_AT_SALON", "CASH", "IN_STORE_CARD", "OTHER"]).optional(),
  internalNotes: z.string().max(1000).optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const parsed = updateApptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const appt = await prisma.appointment.findUnique({
    where: { id: parsed.data.appointmentId },
  });
  if (!appt) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    if (parsed.data.status && parsed.data.status !== appt.status) {
      await tx.appointment.update({
        where: { id: appt.id },
        data: {
          status: parsed.data.status,
          ...(parsed.data.internalNotes !== undefined
            ? { internalNotes: parsed.data.internalNotes }
            : {}),
        },
      });

      if (parsed.data.status === "CANCELLED" || parsed.data.status === "NO_SHOW") {
        await tx.staffReservation.updateMany({
          where: { appointmentId: appt.id, isActive: true },
          data: { isActive: false },
        });
        await tx.resourceReservation.updateMany({
          where: { appointmentId: appt.id, isActive: true },
          data: { isActive: false },
        });
      }

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appt.id,
          fromStatus: appt.status,
          toStatus: parsed.data.status,
          changedBy: user.email,
        },
      });
    }

    if (parsed.data.paymentStatus) {
      await tx.paymentRecord.updateMany({
        where: { appointmentId: appt.id },
        data: {
          status: parsed.data.paymentStatus as PaymentStatus,
          ...(parsed.data.paymentMethod
            ? { method: parsed.data.paymentMethod as PaymentMethod }
            : {}),
          recordedBy: user.email,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "APPOINTMENT_UPDATED",
        entityType: "Appointment",
        entityId: appt.id,
        detailJson: JSON.stringify(parsed.data),
      },
    });
  });

  return NextResponse.json({ ok: true });
}
