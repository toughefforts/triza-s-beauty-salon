import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser, hashPassword } from "@/lib/booking/auth";
import { emitAdminNotification } from "@/lib/booking/events";

export async function GET() {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const [users, auditLogs, backups] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        totpEnabled: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.backupRecord.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    dbHealth: { ok: health.ok },
    users,
    auditLogs,
    backups,
  });
}

const createUserSchema = z.object({
  action: z.enum(["create_user", "update_user", "revoke_sessions", "create_backup"]),
  userId: z.string().optional(),
  email: z.string().trim().email().optional(),
  name: z.string().trim().min(2).max(100).optional(),
  password: z.string().min(10).max(128).optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER"]);
  if (!user) return NextResponse.json({ error: "Owner access required" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
    }

    const d = parsed.data;

    if (d.action === "create_user") {
      if (!d.email || !d.name || !d.password || !d.role) {
        return NextResponse.json({ error: "Email, name, password (min 10 chars), and role are required." }, { status: 400 });
      }
      const created = await prisma.user.create({
        data: {
          email: d.email.toLowerCase(),
          name: d.name,
          passwordHash: hashPassword(d.password),
          role: d.role,
          isActive: true,
        },
        select: { id: true, email: true, name: true, role: true, isActive: true },
      });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADMIN_USER_CREATED",
          entityType: "User",
          entityId: created.id,
          detailJson: JSON.stringify({ email: created.email, role: created.role }),
        },
      });
      return NextResponse.json({ user: created }, { status: 201 });
    }

    if (d.action === "update_user" && d.userId) {
      if (d.userId === user.id && d.isActive === false) {
        return NextResponse.json({ error: "You cannot deactivate your own owner account." }, { status: 400 });
      }
      const updated = await prisma.user.update({
        where: { id: d.userId },
        data: {
          ...(d.role ? { role: d.role } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        },
        select: { id: true, email: true, name: true, role: true, isActive: true },
      });
      if (d.isActive === false) {
        await prisma.session.deleteMany({ where: { userId: d.userId } });
      }
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADMIN_USER_UPDATED",
          entityType: "User",
          entityId: updated.id,
          detailJson: JSON.stringify({ role: updated.role, isActive: updated.isActive }),
        },
      });
      return NextResponse.json({ user: updated });
    }

    if (d.action === "revoke_sessions" && d.userId) {
      await prisma.session.deleteMany({ where: { userId: d.userId } });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADMIN_SESSIONS_REVOKED",
          entityType: "User",
          entityId: d.userId,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (d.action === "create_backup") {
      // Export structured JSON backup into private backups directory (never inside public/)
      const backupsDir = process.env.BACKUP_DIR
        ? path.resolve(process.env.BACKUP_DIR)
        : path.join(process.cwd(), "backups");
      fs.mkdirSync(backupsDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `trizas-backup-${stamp}.json`;
      const fullPath = path.join(backupsDir, filename);

      const [business, locations, settings, hours, categories, services, staff, resources, customers, appointments] =
        await Promise.all([
          prisma.business.findMany(),
          prisma.location.findMany(),
          prisma.businessSettings.findMany(),
          prisma.businessHours.findMany(),
          prisma.serviceCategory.findMany(),
          prisma.service.findMany(),
          prisma.staff.findMany(),
          prisma.resource.findMany(),
          prisma.customer.findMany(),
          prisma.appointment.findMany({ include: { items: true, payments: true } }),
        ]);

      const snapshot = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          business,
          locations,
          settings,
          hours,
          categories,
          services,
          staff,
          resources,
          customers,
          appointments,
        },
        null,
        2
      );
      fs.writeFileSync(fullPath, snapshot, { encoding: "utf8", mode: 0o600 });

      const record = await prisma.backupRecord.create({
        data: {
          filename,
          status: "COMPLETED",
          sizeBytes: Buffer.byteLength(snapshot, "utf8"),
          note: "Manual JSON database snapshot stored in private backups/ directory.",
          createdBy: user.id,
        },
      });

      await prisma.notification.create({
        data: {
          type: "BACKUP_COMPLETED",
          category: "SYSTEM",
          title: "Database Backup Completed",
          message: `Saved ${filename} (${Math.round(record.sizeBytes / 1024)} KB).`,
          entityId: record.id,
          actionUrl: "/admin?tab=security",
        },
      });

      emitAdminNotification({
        type: "BACKUP_COMPLETED",
        category: "SYSTEM",
        title: "Database Backup Completed",
        message: `Saved ${filename}.`,
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "DATABASE_BACKUP_CREATED",
          entityType: "BackupRecord",
          entityId: record.id,
          detailJson: JSON.stringify({ filename, sizeBytes: record.sizeBytes }),
        },
      });

      return NextResponse.json({ backup: record }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("Admin users/security POST error:", err);
    return NextResponse.json({ error: "Unable to complete operation." }, { status: 500 });
  }
}
