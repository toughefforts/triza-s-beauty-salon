import { NextResponse } from "next/server";
import { z } from "zod";
import { PriceType } from "@prisma/client";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { invalidateCatalogCache } from "@/lib/booking/catalog-cache";
import { emitAdminNotification, emitAvailabilityChanged } from "@/lib/booking/events";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const [categories, resources] = await Promise.all([
    prisma.serviceCategory.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        services: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: {
            variations: true,
            staffLinks: { include: { staff: { select: { id: true, name: true } } } },
            resourceLinks: { include: { resource: { select: { id: true, name: true } } } },
            _count: { select: { appointmentItems: true } },
          },
        },
      },
    }),
    prisma.resource.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return NextResponse.json({ categories, resources });
}

const createServiceSchema = z.object({
  type: z.enum(["service", "category", "duplicate", "bulk"]).default("service"),
  categoryId: z.string().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().default(""),
  imageUrl: z.string().nullable().optional(),
  priceCents: z.number().int().min(0).nullable().optional(),
  priceType: z.nativeEnum(PriceType).default("FIXED"),
  durationMinutes: z.number().int().min(5).max(480).nullable().optional(),
  prepBufferMinutes: z.number().int().min(0).max(120).default(0),
  cleanupBufferMinutes: z.number().int().min(0).max(120).default(0),
  isActive: z.boolean().default(true),
  isDraft: z.boolean().default(false),
  onlineBookingEnabled: z.boolean().default(true),
  consultationRequired: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  staffIds: z.array(z.string()).optional(),
  resourceIds: z.array(z.string()).optional(),
  sourceServiceId: z.string().optional(),
  bulkAction: z
    .enum(["activate", "deactivate", "archive", "enable_online", "disable_online", "price_percent"])
    .optional(),
  serviceIds: z.array(z.string()).optional(),
  percentDelta: z.number().min(-90).max(200).optional(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = createServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
    }

    const d = parsed.data;

    if (d.type === "duplicate" && d.sourceServiceId) {
      const source = await prisma.service.findUnique({
        where: { id: d.sourceServiceId },
        include: { staffLinks: true, resourceLinks: true },
      });
      if (!source) return NextResponse.json({ error: "Source service not found." }, { status: 404 });

      const suffix = Date.now().toString(36).slice(-4);
      const copy = await prisma.service.create({
        data: {
          categoryId: source.categoryId,
          name: `${source.name} (Copy)`,
          slug: `${source.slug}-copy-${suffix}`,
          description: source.description,
          imageUrl: source.imageUrl,
          priceCents: source.priceCents,
          priceType: source.priceType,
          durationMinutes: source.durationMinutes,
          prepBufferMinutes: source.prepBufferMinutes,
          cleanupBufferMinutes: source.cleanupBufferMinutes,
          isActive: false,
          isDraft: true,
          onlineBookingEnabled: false,
          consultationRequired: source.consultationRequired,
          sortOrder: source.sortOrder + 1,
          staffLinks: {
            create: source.staffLinks.map((l) => ({
              staffId: l.staffId,
              customDurationMinutes: l.customDurationMinutes,
            })),
          },
          resourceLinks: {
            create: source.resourceLinks.map((r) => ({
              resourceId: r.resourceId,
              quantity: r.quantity,
            })),
          },
        },
      });
      invalidateCatalogCache();
      return NextResponse.json({ service: copy }, { status: 201 });
    }

    if (d.type === "bulk" && d.bulkAction && d.serviceIds?.length) {
      const bulkAction = d.bulkAction;
      const bulkIds = d.serviceIds;
      await prisma.$transaction(async (tx) => {
        if (bulkAction === "activate") {
          await tx.service.updateMany({ where: { id: { in: bulkIds } }, data: { isActive: true, isDraft: false } });
        } else if (bulkAction === "deactivate" || bulkAction === "archive") {
          await tx.service.updateMany({
            where: { id: { in: bulkIds } },
            data: { isActive: false, isDraft: true, onlineBookingEnabled: false },
          });
        } else if (bulkAction === "enable_online") {
          await tx.service.updateMany({
            where: { id: { in: bulkIds }, priceCents: { not: null }, durationMinutes: { not: null } },
            data: { onlineBookingEnabled: true, isActive: true, isDraft: false },
          });
        } else if (bulkAction === "disable_online") {
          await tx.service.updateMany({
            where: { id: { in: bulkIds } },
            data: { onlineBookingEnabled: false },
          });
        } else if (bulkAction === "price_percent" && typeof d.percentDelta === "number") {
          const targets = await tx.service.findMany({
            where: { id: { in: bulkIds }, priceCents: { not: null } },
          });
          for (const svc of targets) {
            const nextCents = Math.max(0, Math.round(svc.priceCents! * (1 + d.percentDelta / 100)));
            await tx.service.update({ where: { id: svc.id }, data: { priceCents: nextCents } });
          }
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: `BULK_SERVICE_${bulkAction.toUpperCase()}`,
            entityType: "Service",
            detailJson: JSON.stringify({ count: bulkIds.length, percentDelta: d.percentDelta }),
          },
        });
      });
      invalidateCatalogCache();
      emitAvailabilityChanged("services_bulk_updated");
      return NextResponse.json({ ok: true });
    }

    if (d.type === "category") {
      if (!d.name || !d.slug) return NextResponse.json({ error: "Name and slug required." }, { status: 400 });
      const category = await prisma.serviceCategory.create({
        data: {
          name: d.name,
          slug: d.slug,
          description: d.description || null,
          sortOrder: d.sortOrder,
          isActive: d.isActive,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "SERVICE_CATEGORY_CREATED",
          entityType: "ServiceCategory",
          entityId: category.id,
          detailJson: JSON.stringify({ name: category.name }),
        },
      });
      invalidateCatalogCache();
      return NextResponse.json({ category }, { status: 201 });
    }

    if (!d.categoryId || !d.name || !d.slug) {
      return NextResponse.json({ error: "categoryId, name, and slug are required." }, { status: 400 });
    }

    const service = await prisma.service.create({
      data: {
        categoryId: d.categoryId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        imageUrl: d.imageUrl ?? null,
        priceCents: d.priceCents ?? null,
        priceType: d.priceType,
        durationMinutes: d.durationMinutes ?? null,
        prepBufferMinutes: d.prepBufferMinutes,
        cleanupBufferMinutes: d.cleanupBufferMinutes,
        isActive: d.isActive,
        isDraft: d.isDraft,
        onlineBookingEnabled: d.onlineBookingEnabled,
        consultationRequired: d.consultationRequired,
        sortOrder: d.sortOrder,
        ...(d.staffIds?.length
          ? { staffLinks: { create: d.staffIds.map((staffId) => ({ staffId })) } }
          : {}),
        ...(d.resourceIds?.length
          ? { resourceLinks: { create: d.resourceIds.map((resourceId) => ({ resourceId, quantity: 1 })) } }
          : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "SERVICE_CREATED",
        entityType: "Service",
        entityId: service.id,
        detailJson: JSON.stringify({ name: service.name, priceCents: service.priceCents }),
      },
    });
    invalidateCatalogCache();
    emitAvailabilityChanged("service_created");
    emitAdminNotification({
      type: "CONTENT_UPDATED",
      category: "CATALOG",
      title: `Service Created: ${service.name}`,
      message: `${user.name} added ${service.name}.`,
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("Admin services POST error:", err);
    return NextResponse.json({ error: "Unable to create service or category." }, { status: 500 });
  }
}

const patchServiceSchema = z.object({
  id: z.string().min(1),
  categoryId: z.string().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().optional(),
  imageUrl: z.string().nullable().optional(),
  priceCents: z.number().int().min(0).nullable().optional(),
  priceType: z.nativeEnum(PriceType).optional(),
  durationMinutes: z.number().int().min(5).max(480).nullable().optional(),
  prepBufferMinutes: z.number().int().min(0).max(120).optional(),
  cleanupBufferMinutes: z.number().int().min(0).max(120).optional(),
  isActive: z.boolean().optional(),
  isDraft: z.boolean().optional(),
  onlineBookingEnabled: z.boolean().optional(),
  consultationRequired: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  staffIds: z.array(z.string()).optional(),
  resourceIds: z.array(z.string()).optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = patchServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
    }

    const { id, staffIds, resourceIds, ...updates } = parsed.data;
    const service = await prisma.$transaction(async (tx) => {
      const updated = await tx.service.update({
        where: { id },
        data: updates,
      });
      if (staffIds) {
        await tx.staffService.deleteMany({ where: { serviceId: id } });
        if (staffIds.length > 0) {
          await tx.staffService.createMany({
            data: staffIds.map((staffId) => ({ staffId, serviceId: id })),
            skipDuplicates: true,
          });
        }
      }
      if (resourceIds) {
        await tx.serviceResource.deleteMany({ where: { serviceId: id } });
        if (resourceIds.length > 0) {
          await tx.serviceResource.createMany({
            data: resourceIds.map((resourceId) => ({ resourceId, serviceId: id, quantity: 1 })),
            skipDuplicates: true,
          });
        }
      }
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "SERVICE_UPDATED",
          entityType: "Service",
          entityId: id,
          detailJson: JSON.stringify(updates),
        },
      });
      return updated;
    });

    invalidateCatalogCache();
    emitAvailabilityChanged("service_updated");
    return NextResponse.json({ service });
  } catch (err) {
    console.error("Admin services PATCH error:", err);
    return NextResponse.json({ error: "Unable to update service." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing service id." }, { status: 400 });

  const svc = await prisma.service.findUnique({
    where: { id },
    include: { _count: { select: { appointmentItems: true } } },
  });
  if (!svc) return NextResponse.json({ error: "Service not found." }, { status: 404 });

  if (svc._count.appointmentItems > 0) {
    return NextResponse.json(
      {
        error: `Cannot permanently delete "${svc.name}" because ${svc._count.appointmentItems} appointment record(s) reference it. Archive or deactivate it instead to preserve history.`,
        hasAppointments: true,
        appointmentCount: svc._count.appointmentItems,
      },
      { status: 409 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.service.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "SERVICE_DELETED",
        entityType: "Service",
        entityId: id,
        detailJson: JSON.stringify({ name: svc.name }),
      },
    });
  });

  invalidateCatalogCache();
  emitAvailabilityChanged("service_deleted");
  return NextResponse.json({ ok: true });
}
