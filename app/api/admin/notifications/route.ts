import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || undefined;
  const priority = searchParams.get("priority") || undefined;
  const unreadOnly = searchParams.get("unread") === "true";
  const includeArchived = searchParams.get("archived") === "true";
  const q = searchParams.get("q")?.trim();

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: {
        isArchived: includeArchived ? undefined : false,
        ...(category ? { category } : {}),
        ...(priority ? { priority } : {}),
        ...(unreadOnly ? { isRead: false } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { message: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.notification.count({
      where: { isRead: false, isArchived: false },
    }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

const patchNotificationSchema = z.object({
  action: z.enum(["mark_read", "mark_all_read", "archive", "archive_read"]),
  id: z.string().optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const body = await request.json();
  const parsed = patchNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notification action." }, { status: 400 });
  }

  const { action, id } = parsed.data;
  if (action === "mark_read" && id) {
    await prisma.notification.update({ where: { id }, data: { isRead: true } });
  } else if (action === "mark_all_read") {
    await prisma.notification.updateMany({ where: { isRead: false }, data: { isRead: true } });
  } else if (action === "archive" && id) {
    await prisma.notification.update({ where: { id }, data: { isArchived: true, isRead: true } });
  } else if (action === "archive_read") {
    await prisma.notification.updateMany({
      where: { isRead: true, isArchived: false },
      data: { isArchived: true },
    });
  }

  const unreadCount = await prisma.notification.count({
    where: { isRead: false, isArchived: false },
  });

  return NextResponse.json({ ok: true, unreadCount });
}
