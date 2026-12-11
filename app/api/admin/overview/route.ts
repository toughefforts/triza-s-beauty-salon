import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { formatDateInZone, SALON_TIME_ZONE, zonedMinutesToUtcDate, addDaysToDateStr } from "@/lib/booking/timezone";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const now = new Date();
  const todayStr = formatDateInZone(now, SALON_TIME_ZONE);
  const todayStart = zonedMinutesToUtcDate(todayStr, 0, SALON_TIME_ZONE);
  const todayEnd = zonedMinutesToUtcDate(addDaysToDateStr(todayStr, 1), 0, SALON_TIME_ZONE);

  const [
    todayCount,
    upcomingCount,
    completedCount,
    cancelledCount,
    noShowCount,
    estimatedAgg,
    collectedAgg,
    notifications,
    recentAppointments,
    topItems,
    waitlistCount,
  ] = await Promise.all([
    prisma.appointment.count({
      where: {
        startAt: { gte: todayStart, lt: todayEnd },
        status: { in: ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "PENDING_APPROVAL"] },
      },
    }),
    prisma.appointment.count({
      where: {
        startAt: { gte: now },
        status: { in: ["CONFIRMED", "PENDING_APPROVAL"] },
      },
    }),
    prisma.appointment.count({ where: { status: "COMPLETED" } }),
    prisma.appointment.count({ where: { status: "CANCELLED" } }),
    prisma.appointment.count({ where: { status: "NO_SHOW" } }),
    prisma.appointment.aggregate({
      where: { status: { in: ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "COMPLETED"] } },
      _sum: { totalPriceCents: true },
    }),
    prisma.paymentRecord.aggregate({
      where: { status: "PAID" },
      _sum: { amountCents: true },
    }),
    prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.appointment.findMany({
      include: {
        customer: { select: { fullName: true, phone: true } },
        items: { include: { staff: { select: { name: true } } } },
        payments: true,
      },
      orderBy: { startAt: "desc" },
      take: 25,
    }),
    prisma.appointmentItem.groupBy({
      by: ["serviceNameSnap"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 5,
    }),
    prisma.waitlistEntry.count({ where: { status: "ACTIVE" } }),
  ]);

  return NextResponse.json({
    metrics: {
      todayCount,
      upcomingCount,
      completedCount,
      cancelledCount,
      noShowCount,
      waitlistCount,
      estimatedRevenueCents: estimatedAgg._sum.totalPriceCents ?? 0,
      collectedRevenueCents: collectedAgg._sum.amountCents ?? 0,
    },
    topServices: topItems.map((t) => ({ name: t.serviceNameSnap, count: t._count.id })),
    notifications,
    recentAppointments,
  });
}
