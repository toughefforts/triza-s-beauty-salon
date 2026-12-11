import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import {
  addDaysToDateStr,
  formatDateInZone,
  getDayOfWeekInZone,
  parseTimeToMinutes,
  SALON_TIME_ZONE,
  zonedMinutesToUtcDate,
} from "@/lib/booking/timezone";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const now = new Date();
  const todayStr = formatDateInZone(now, SALON_TIME_ZONE);
  const todayStart = zonedMinutesToUtcDate(todayStr, 0, SALON_TIME_ZONE);
  const todayEnd = zonedMinutesToUtcDate(addDaysToDateStr(todayStr, 1), 0, SALON_TIME_ZONE);
  const dow = getDayOfWeekInZone(todayStr);

  const [todayAppointments, staff, resources, waitlistWaiting] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        startAt: { gte: todayStart, lt: todayEnd },
        status: { notIn: ["EXPIRED"] },
      },
      include: {
        customer: { select: { id: true, fullName: true, phone: true, email: true } },
        items: {
          include: {
            staff: { select: { id: true, name: true } },
          },
        },
        resourceReservations: {
          where: { isActive: true },
          include: { resource: { select: { id: true, name: true } } },
        },
        payments: true,
      },
      orderBy: { startAt: "asc" },
    }),
    prisma.staff.findMany({
      where: { isActive: true },
      include: {
        schedules: { where: { dayOfWeek: dow } },
        breaks: {
          where: {
            OR: [{ date: todayStr }, { dayOfWeek: dow }],
          },
        },
        reservations: {
          where: { isActive: true, startAt: { lte: now }, endAt: { gt: now } },
        },
      },
      orderBy: { priorityOrder: "asc" },
    }),
    prisma.resource.findMany({
      where: { isActive: true },
      include: {
        reservations: {
          where: { isActive: true, startAt: { lte: now }, endAt: { gt: now } },
        },
      },
    }),
    prisma.waitlistEntry.findMany({
      where: { status: "ACTIVE" },
      include: {
        customer: { select: { fullName: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const nowMinutesStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: SALON_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const nowMinutes = parseTimeToMinutes(nowMinutesStr);

  const staffLive = staff.map((s) => {
    const isOccupied = s.reservations.length > 0;
    const onBreak = s.breaks.some(
      (b) => nowMinutes >= parseTimeToMinutes(b.startTime) && nowMinutes < parseTimeToMinutes(b.endTime)
    );
    const schedule = s.schedules[0];
    const isScheduledToday = schedule?.isWorking ?? false;
    return {
      id: s.id,
      name: s.name,
      title: s.title,
      status: !isScheduledToday
        ? "OFF_TODAY"
        : isOccupied
          ? "OCCUPIED"
          : onBreak
            ? "ON_BREAK"
            : "AVAILABLE",
    };
  });

  const resourceLive = resources.map((r) => {
    const used = r.reservations.reduce((sum, res) => sum + res.quantity, 0);
    return {
      id: r.id,
      name: r.name,
      type: r.type,
      capacity: r.capacity,
      occupied: used,
      available: Math.max(0, r.capacity - used),
    };
  });

  const inProgress = todayAppointments.filter((a) => a.status === "IN_PROGRESS");
  const arrivingSoon = todayAppointments.filter(
    (a) =>
      (a.status === "CONFIRMED" || a.status === "CHECKED_IN") &&
      a.startAt.getTime() >= now.getTime() - 15 * 60_000 &&
      a.startAt.getTime() <= now.getTime() + 60 * 60_000
  );
  const delayed = todayAppointments.filter(
    (a) => a.status === "CONFIRMED" && a.startAt.getTime() < now.getTime() - 5 * 60_000
  );

  return NextResponse.json({
    serverTimeIso: now.toISOString(),
    todayDate: todayStr,
    inProgress,
    arrivingSoon,
    delayed,
    todayAppointments,
    staffLive,
    resourceLive,
    waitlistWaiting,
  });
}
