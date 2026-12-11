import { NextResponse } from "next/server";
import { z } from "zod";
import { PriceType } from "@prisma/client";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { invalidateCatalogCache } from "@/lib/booking/catalog-cache";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const categories = await prisma.serviceCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      services: {
        orderBy: { sortOrder: "asc" },
        include: {
          variations: true,
          staffLinks: { include: { staff: { select: { id: true, name: true } } } },
          resourceLinks: { include: { resource: { select: { id: true, name: true } } } },
        },
      },
    },
  });

  return NextResponse.json({ categories });
}

const createServiceSchema = z.object({
  type: z.enum(["service", "category"]).default("service"),
  categoryId: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120),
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
    if (d.type === "category") {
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

    if (!d.categoryId) {
      return NextResponse.json({ error: "categoryId is required for a service." }, { status: 400 });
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

    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("Admin services POST error:", err);
    return NextResponse.json({ error: "Unable to create service or category." }, { status: 500 });
  }
}

const patchServiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().optional(),
  priceCents: z.number().int().min(0).nullable().optional(),
  priceType: z.nativeEnum(PriceType).optional(),
  durationMinutes: z.number().int().min(5).max(480).nullable().optional(),
  prepBufferMinutes: z.number().int().min(0).max(120).optional(),
  cleanupBufferMinutes: z.number().int().min(0).max(120).optional(),
  isActive: z.boolean().optional(),
  isDraft: z.boolean().optional(),
  onlineBookingEnabled: z.boolean().optional(),
  consultationRequired: z.boolean().optional(),
  staffIds: z.array(z.string()).optional(),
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

    const { id, staffIds, ...updates } = parsed.data;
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
    return NextResponse.json({ service });
  } catch (err) {
    console.error("Admin services PATCH error:", err);
    return NextResponse.json({ error: "Unable to update service." }, { status: 500 });
  }
}
