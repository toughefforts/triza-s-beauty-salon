import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import {
  addDaysToDateStr,
  formatDateInZone,
  SALON_TIME_ZONE,
  zonedMinutesToUtcDate,
} from "@/lib/booking/timezone";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const rangeDays = Math.min(90, Math.max(1, Number(searchParams.get("days") ?? 30)));

  const now = new Date();
  const todayStr = formatDateInZone(now, SALON_TIME_ZONE);
  const todayStart = zonedMinutesToUtcDate(todayStr, 0, SALON_TIME_ZONE);
  const todayEnd = zonedMinutesToUtcDate(addDaysToDateStr(todayStr, 1), 0, SALON_TIME_ZONE);
  const rangeStart = zonedMinutesToUtcDate(addDaysToDateStr(todayStr, -rangeDays), 0, SALON_TIME_ZONE);

  const [
    todayCount,
    upcomingCount,
    completedCount,
    cancelledCount,
    noShowCount,
    estimatedAgg,
    collectedAgg,
    notifications,
    unreadNotifications,
    recentAppointments,
    topItems,
    waitlistCount,
    rangeAppointments,
    totalCustomers,
    returningCustomers,
    activeStaffCount,
    activeResources,
    newEnquiriesCount,
    pendingReviewsCount,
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
      where: { isArchived: false },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.notification.count({
      where: { isRead: false, isArchived: false },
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
      take: 6,
    }),
    prisma.waitlistEntry.count({ where: { status: "ACTIVE" } }),
    prisma.appointment.findMany({
      where: { startAt: { gte: rangeStart } },
      select: { startAt: true, status: true, source: true, totalPriceCents: true },
    }),
    prisma.customer.count(),
    prisma.customer.count({
      where: { appointments: { some: { status: "COMPLETED" } } },
    }),
    prisma.staff.count({ where: { isActive: true, isApproved: true } }),
    prisma.resource.aggregate({
      where: { isActive: true },
      _sum: { capacity: true },
    }),
    prisma.contactEnquiry.count({ where: { status: "NEW" } }),
    prisma.reviewRecord.count({ where: { isPublished: false } }),
  ]);

  // Compute genuine daily trend for last 7 days
  const dailyTrend: { date: string; count: number; revenueCents: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = addDaysToDateStr(todayStr, -i);
    const matching = rangeAppointments.filter(
      (a) => formatDateInZone(a.startAt, SALON_TIME_ZONE) === dStr && a.status !== "CANCELLED"
    );
    dailyTrend.push({
      date: dStr.slice(5),
      count: matching.length,
      revenueCents: matching.reduce((s, a) => s + a.totalPriceCents, 0),
    });
  }

  // Booking source distribution
  const sourceCounts = new Map<string, number>();
  for (const a of rangeAppointments) {
    sourceCounts.set(a.source, (sourceCounts.get(a.source) ?? 0) + 1);
  }

  // Peak booking hours
  const hourCounts = new Map<number, number>();
  for (const a of rangeAppointments) {
    if (a.status === "CANCELLED") continue;
    const hr = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: SALON_TIME_ZONE,
        hour: "numeric",
        hour12: false,
      }).format(a.startAt)
    );
    hourCounts.set(hr, (hourCounts.get(hr) ?? 0) + 1);
  }
  const peakHours = Array.from(hourCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([hour, count]) => ({
      hourLabel: `${hour % 12 === 0 ? 12 : hour % 12}:00 ${hour >= 12 ? "PM" : "AM"}`,
      count,
    }));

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
      totalCustomers,
      returningCustomers,
      activeStaffCount,
      totalSeatCapacity: activeResources._sum.capacity ?? 0,
      newEnquiriesCount,
      pendingReviewsCount,
      unreadNotifications,
    },
    charts: {
      dailyTrend,
      sourceDistribution: Array.from(sourceCounts.entries()).map(([source, count]) => ({
        source,
        count,
      })),
      peakHours,
    },
    topServices: topItems.map((t) => ({ name: t.serviceNameSnap, count: t._count.id })),
    notifications,
    recentAppointments,
  });
}
