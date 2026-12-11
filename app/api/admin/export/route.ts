import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser, generatePublicBookingRef } from "@/lib/booking/auth";
import { formatTimeInZone, formatUsDateInZone, zonedMinutesToUtcDate } from "@/lib/booking/timezone";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "appointments";

  if (type === "audit") {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      include: { user: { select: { email: true, role: true } } },
    });
    const header = ["Timestamp", "User", "Role", "Action", "EntityType", "EntityId", "Details"];
    const rows = logs.map((l) => [
      l.createdAt.toISOString(),
      l.user?.email ?? "System",
      l.user?.role ?? "",
      l.action,
      l.entityType,
      l.entityId ?? "",
      l.detailJson ?? "",
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="trizas-audit-logs.csv"',
      },
    });
  }

  const appointments = await prisma.appointment.findMany({
    orderBy: { startAt: "desc" },
    take: 1000,
    include: {
      customer: true,
      items: { include: { staff: { select: { name: true } } } },
      payments: true,
    },
  });

  const header = [
    "Reference",
    "Date (ET)",
    "Start Time (ET)",
    "End Time (ET)",
    "Status",
    "Source",
    "Customer",
    "Phone",
    "Email",
    "Services",
    "Specialists",
    "Duration (min)",
    "Estimated Total ($)",
    "Payment Status",
  ];

  const rows = appointments.map((a) => [
    a.publicRef,
    formatUsDateInZone(a.startAt),
    formatTimeInZone(a.startAt),
    formatTimeInZone(a.endAt),
    a.status,
    a.source,
    a.customer.fullName,
    a.customer.phone,
    a.customer.email,
    a.items.map((i) => i.serviceNameSnap).join(" + "),
    a.items.map((i) => i.staff?.name ?? "Unassigned").join(" / "),
    a.totalDurationMinutes,
    (a.totalPriceCents / 100).toFixed(2),
    a.payments[0]?.status ?? "UNPAID",
  ]);

  const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="trizas-appointments.csv"',
    },
  });
}

const legacyImportSchema = z.object({
  rows: z
    .array(
      z.object({
        dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        startMinutes: z.number().int().min(0).max(1439),
        durationMinutes: z.number().int().min(5).max(480),
        priceCents: z.number().int().min(0),
        serviceName: z.string().trim().min(1),
        customerName: z.string().trim().min(1),
        customerPhone: z.string().trim().min(5),
        customerEmail: z.string().trim().email(),
        notes: z.string().optional(),
      })
    )
    .min(1)
    .max(200),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = legacyImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid import rows", issues: parsed.error.issues }, { status: 400 });
    }

    const location = await prisma.location.findFirst({ where: { isPrimary: true } });
    if (!location) {
      return NextResponse.json({ error: "Primary location missing." }, { status: 400 });
    }

    const fallbackService = await prisma.service.findFirst({ where: { isActive: true } });
    if (!fallbackService) {
      return NextResponse.json({ error: "At least one service must exist before importing." }, { status: 400 });
    }

    let importedCount = 0;
    await prisma.$transaction(async (tx) => {
      for (const row of parsed.data.rows) {
        const startAt = zonedMinutesToUtcDate(row.dateStr, row.startMinutes);
        const endAt = new Date(startAt.getTime() + row.durationMinutes * 60_000);

        let customer = await tx.customer.findFirst({
          where: { email: row.customerEmail.toLowerCase(), phone: row.customerPhone },
        });
        if (!customer) {
          customer = await tx.customer.create({
            data: {
              fullName: row.customerName,
              phone: row.customerPhone,
              email: row.customerEmail.toLowerCase(),
            },
          });
        }

        const matchedService =
          (await tx.service.findFirst({
            where: { name: { equals: row.serviceName, mode: "insensitive" } },
          })) ?? fallbackService;

        await tx.appointment.create({
          data: {
            publicRef: generatePublicBookingRef(),
            locationId: location.id,
            customerId: customer.id,
            status: "CONFIRMED",
            source: "IMPORTED_LEGACY",
            startAt,
            endAt,
            totalDurationMinutes: row.durationMinutes,
            totalPriceCents: row.priceCents,
            internalNotes: row.notes ? `[Legacy Import] ${row.notes}` : "[Legacy Import]",
            createdByUserId: user.id,
            items: {
              create: {
                serviceId: matchedService.id,
                serviceNameSnap: row.serviceName,
                priceCentsSnap: row.priceCents,
                durationMinSnap: row.durationMinutes,
                startAt,
                endAt,
              },
            },
            payments: {
              create: {
                amountCents: row.priceCents,
                status: "UNPAID",
                method: "PAY_AT_SALON",
                recordedBy: user.id,
              },
            },
            statusHistory: {
              create: {
                toStatus: "CONFIRMED",
                changedBy: user.id,
                note: "Imported via validated legacy appointment import",
              },
            },
          },
        });
        importedCount += 1;
      }

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "LEGACY_APPOINTMENTS_IMPORTED",
          entityType: "Appointment",
          detailJson: JSON.stringify({ importedCount }),
        },
      });
    });

    return NextResponse.json({ importedCount }, { status: 201 });
  } catch (err) {
    console.error("Legacy import POST error:", err);
    return NextResponse.json({ error: "Unable to import appointments." }, { status: 500 });
  }
}
