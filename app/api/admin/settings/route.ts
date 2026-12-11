import { NextResponse } from "next/server";
import { z } from "zod";
import { StaffAssignmentStrategy } from "@prisma/client";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { invalidateCatalogCache } from "@/lib/booking/catalog-cache";
import { emitAvailabilityChanged } from "@/lib/booking/events";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const [business, location, settings, hours, holidays, overrides, resources] = await Promise.all([
    prisma.business.findFirst(),
    prisma.location.findFirst({ where: { isPrimary: true } }),
    prisma.businessSettings.findFirst(),
    prisma.businessHours.findMany({ orderBy: { dayOfWeek: "asc" } }),
    prisma.holiday.findMany({ orderBy: { date: "asc" } }),
    prisma.operatingHoursOverride.findMany({ orderBy: { date: "desc" } }),
    prisma.resource.findMany({ orderBy: { name: "asc" } }),
  ]);

  return NextResponse.json({
    business,
    location,
    settings,
    hours,
    holidays,
    overrides,
    resources,
  });
}

const settingsPatchSchema = z.object({
  action: z
    .enum(["update_settings", "update_hours", "add_holiday", "delete_holiday", "upsert_override", "upsert_resource"])
    .default("update_settings"),
  settings: z
    .object({
      slotIntervalMinutes: z.number().int().min(5).max(60).optional(),
      maxBookingWindowDays: z.number().int().min(1).max(365).optional(),
      minBookingNoticeMinutes: z.number().int().min(0).max(10080).optional(),
      holdDurationMinutes: z.number().int().min(1).max(30).optional(),
      cancellationCutoffHours: z.number().int().min(0).max(168).optional(),
      reschedulingCutoffHours: z.number().int().min(0).max(168).optional(),
      maxServicesPerBooking: z.number().int().min(1).max(15).optional(),
      allowSameDayBooking: z.boolean().optional(),
      autoConfirmBookings: z.boolean().optional(),
      walkInEnabled: z.boolean().optional(),
      publicBookingEnabled: z.boolean().optional(),
      amberThresholdSlots: z.number().int().min(1).max(20).optional(),
      staffAssignmentStrategy: z.nativeEnum(StaffAssignmentStrategy).optional(),
      hoursProvisional: z.boolean().optional(),
      cancellationPolicyText: z.string().trim().min(5).max(1000).optional(),
    })
    .optional(),
  hours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isOpen: z.boolean(),
        openTime: z.string().regex(/^\d{2}:\d{2}$/),
        closeTime: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .optional(),
  holiday: z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(2).max(120).optional(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      isRecurring: z.boolean().optional(),
      isClosed: z.boolean().optional(),
    })
    .optional(),
  override: z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      isEmergency: z.boolean().default(false),
      isClosed: z.boolean().default(false),
      openTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
      closeTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
      reason: z.string().nullable().optional(),
    })
    .optional(),
  resource: z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(2).max(100),
      type: z.string().trim().min(2).max(60),
      capacity: z.number().int().min(1).max(50),
      isActive: z.boolean().default(true),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = settingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
    }

    const location = await prisma.location.findFirst({ where: { isPrimary: true } });
    const business = await prisma.business.findFirst();
    if (!location || !business) {
      return NextResponse.json({ error: "Business location not initialized." }, { status: 400 });
    }

    const d = parsed.data;
    if (d.action === "update_settings" && d.settings) {
      const updated = await prisma.businessSettings.update({
        where: { businessId: business.id },
        data: d.settings,
      });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "SETTINGS_UPDATED",
          entityType: "BusinessSettings",
          entityId: updated.id,
          detailJson: JSON.stringify(d.settings),
        },
      });
      invalidateCatalogCache();
      emitAvailabilityChanged("settings_updated");
      return NextResponse.json({ settings: updated });
    }

    if (d.action === "update_hours" && d.hours) {
      await prisma.$transaction(async (tx) => {
        for (const row of d.hours!) {
          await tx.businessHours.upsert({
            where: { locationId_dayOfWeek: { locationId: location.id, dayOfWeek: row.dayOfWeek } },
            create: { locationId: location.id, ...row },
            update: { isOpen: row.isOpen, openTime: row.openTime, closeTime: row.closeTime },
          });
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "BUSINESS_HOURS_UPDATED",
            entityType: "Location",
            entityId: location.id,
          },
        });
      });
      return NextResponse.json({ ok: true });
    }

    if (d.action === "add_holiday" && d.holiday?.name && d.holiday?.date) {
      const holiday = await prisma.holiday.create({
        data: {
          locationId: location.id,
          name: d.holiday.name,
          date: d.holiday.date,
          isRecurring: d.holiday.isRecurring ?? false,
          isClosed: d.holiday.isClosed ?? true,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "HOLIDAY_ADDED",
          entityType: "Holiday",
          entityId: holiday.id,
          detailJson: JSON.stringify(holiday),
        },
      });
      return NextResponse.json({ holiday }, { status: 201 });
    }

    if (d.action === "delete_holiday" && d.holiday?.id) {
      await prisma.holiday.delete({ where: { id: d.holiday.id } });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "HOLIDAY_DELETED",
          entityType: "Holiday",
          entityId: d.holiday.id,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (d.action === "upsert_override" && d.override) {
      const override = await prisma.operatingHoursOverride.upsert({
        where: { locationId_date: { locationId: location.id, date: d.override.date } },
        create: {
          locationId: location.id,
          date: d.override.date,
          isEmergency: d.override.isEmergency,
          isClosed: d.override.isClosed,
          openTime: d.override.openTime ?? null,
          closeTime: d.override.closeTime ?? null,
          reason: d.override.reason ?? null,
        },
        update: {
          isEmergency: d.override.isEmergency,
          isClosed: d.override.isClosed,
          openTime: d.override.openTime ?? null,
          closeTime: d.override.closeTime ?? null,
          reason: d.override.reason ?? null,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "OPERATING_HOURS_OVERRIDE_SAVED",
          entityType: "OperatingHoursOverride",
          entityId: override.id,
          detailJson: JSON.stringify(override),
        },
      });
      return NextResponse.json({ override });
    }

    if (d.action === "upsert_resource" && d.resource) {
      const resource = d.resource.id
        ? await prisma.resource.update({
            where: { id: d.resource.id },
            data: {
              name: d.resource.name,
              type: d.resource.type,
              capacity: d.resource.capacity,
              isActive: d.resource.isActive,
            },
          })
        : await prisma.resource.create({
            data: {
              locationId: location.id,
              name: d.resource.name,
              type: d.resource.type,
              capacity: d.resource.capacity,
              isActive: d.resource.isActive,
            },
          });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "RESOURCE_SAVED",
          entityType: "Resource",
          entityId: resource.id,
        },
      });
      return NextResponse.json({ resource });
    }

    return NextResponse.json({ error: "Unsupported settings action." }, { status: 400 });
  } catch (err) {
    console.error("Admin settings PATCH error:", err);
    return NextResponse.json({ error: "Unable to save settings." }, { status: 500 });
  }
}
