import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { invalidateCatalogCache } from "@/lib/booking/catalog-cache";
import { emitAvailabilityChanged } from "@/lib/booking/events";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const staff = await prisma.staff.findMany({
    include: {
      services: true,
      schedules: true,
      breaks: true,
      timeOff: true,
    },
    orderBy: { priorityOrder: "asc" },
  });

  return NextResponse.json({ staff });
}

const createStaffSchema = z.object({
  name: z.string().trim().min(2),
  title: z.string().trim().min(2),
  bio: z.string().optional(),
  isActive: z.boolean().default(true),
  isApproved: z.boolean().default(true),
  serviceIds: z.array(z.string()).default([]),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid staff data." }, { status: 400 });

  const location = await prisma.location.findFirst({ where: { isPrimary: true } });
  if (!location) return NextResponse.json({ error: "Primary location missing." }, { status: 400 });

  const created = await prisma.staff.create({
    data: {
      locationId: location.id,
      name: parsed.data.name,
      title: parsed.data.title,
      bio: parsed.data.bio ?? null,
      isActive: parsed.data.isActive,
      isApproved: parsed.data.isApproved,
      services: {
        create: parsed.data.serviceIds.map((serviceId) => ({ serviceId })),
      },
      schedules: {
        create: [0, 1, 2, 3, 4, 5, 6].map((dow) => ({
          dayOfWeek: dow,
          isWorking: true,
          startTime: "10:00",
          endTime: dow === 0 ? "19:00" : "20:00",
        })),
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "STAFF_CREATED",
      entityType: "Staff",
      entityId: created.id,
    },
  });

  return NextResponse.json({ staff: created }, { status: 201 });
}

const updateStaffSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  isApproved: z.boolean().optional(),
  addTimeOff: z
    .object({
      startAt: z.string(),
      endAt: z.string(),
      reason: z.string().optional(),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const parsed = updateStaffSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload." }, { status: 400 });

  if (parsed.data.isActive !== undefined || parsed.data.isApproved !== undefined) {
    await prisma.staff.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.isApproved !== undefined ? { isApproved: parsed.data.isApproved } : {}),
      },
    });
  }

  if (parsed.data.addTimeOff) {
    await prisma.staffTimeOff.create({
      data: {
        staffId: parsed.data.id,
        startAt: new Date(parsed.data.addTimeOff.startAt),
        endAt: new Date(parsed.data.addTimeOff.endAt),
        reason: parsed.data.addTimeOff.reason ?? null,
        isApproved: true,
      },
    });
  }

  invalidateCatalogCache();
  emitAvailabilityChanged("staff_updated");
  return NextResponse.json({ ok: true });
}
