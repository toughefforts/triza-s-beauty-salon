import {
  SALON_TIME_ZONE,
  formatDateInZone,
  formatMinutes12Hour,
  getDayOfWeekInZone,
  parseTimeToMinutes,
  zonedMinutesToUtcDate,
} from "@/lib/booking/timezone";

export type CalendarDayStatus = "green" | "amber" | "red" | "gray";
export type AssignmentStrategy =
  | "EARLIEST_AVAILABLE"
  | "LEAST_OCCUPIED"
  | "BALANCED_WORKLOAD"
  | "ADMIN_PRIORITY";

export interface IntervalUtc {
  startAt: Date;
  endAt: Date;
}

export interface EngineServiceInput {
  id: string;
  name: string;
  durationMinutes: number | null;
  prepBufferMinutes: number;
  cleanupBufferMinutes: number;
  priceCents: number | null;
  isActive: boolean;
  isDraft: boolean;
  onlineBookingEnabled: boolean;
  minAdvanceMinutes?: number | null;
  requiredResources: { resourceId: string; quantity: number }[];
}

export interface EngineStaffInput {
  id: string;
  name: string;
  isActive: boolean;
  isApproved: boolean;
  priorityOrder: number;
  qualifiedServiceIds: string[];
  customDurations?: Record<string, number>;
  weeklySchedules: { dayOfWeek: number; isWorking: boolean; startTime: string; endTime: string }[];
  breaks: { dayOfWeek: number | null; date: string | null; startTime: string; endTime: string }[];
  timeOff: IntervalUtc[];
  occupiedReservations: IntervalUtc[];
}

export interface EngineResourceInput {
  id: string;
  capacity: number;
  isActive: boolean;
  occupiedReservations: { startAt: Date; endAt: Date; quantity: number }[];
}

export interface EngineBusinessDayContext {
  dateStr: string;
  timeZone?: string;
  nowUtc: Date;
  slotIntervalMinutes: number;
  minBookingNoticeMinutes: number;
  maxBookingWindowDays: number;
  allowSameDayBooking: boolean;
  amberThresholdSlots: number;
  assignmentStrategy: AssignmentStrategy;
  weeklyHours: { dayOfWeek: number; isOpen: boolean; openTime: string; closeTime: string }[];
  holidays: { date: string; isRecurring: boolean; isClosed: boolean }[];
  overrides: {
    date: string;
    isEmergency: boolean;
    isClosed: boolean;
    openTime: string | null;
    closeTime: string | null;
  }[];
  activeHolds: { staffId: string | null; startAt: Date; endAt: Date; expiresAt: Date }[];
}

export interface AllocatedSegment {
  serviceId: string;
  staffId: string;
  staffName: string;
  serviceStartAt: Date;
  serviceEndAt: Date;
  occupiedStartAt: Date;
  occupiedEndAt: Date;
}

export interface AvailableSlot {
  startMinutes: number;
  startTimeLabel: string;
  endTimeLabel: string;
  period: "morning" | "afternoon" | "evening";
  startAtUtc: string;
  endAtUtc: string;
  remainingCapacity: number;
  segments: AllocatedSegment[];
}

export function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  // Half-open [start, end): adjacent intervals [11:00, 12:00) and [12:00, 13:00) do NOT overlap.
  return aStart < bEnd && bStart < aEnd;
}

export function resolveOperatingWindowForDate(ctx: EngineBusinessDayContext): {
  isOpen: boolean;
  openMinutes: number;
  closeMinutes: number;
  reason?: string;
} {
  const tz = ctx.timeZone ?? SALON_TIME_ZONE;
  const todayLocal = formatDateInZone(ctx.nowUtc, tz);

  if (ctx.dateStr < todayLocal) {
    return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Date is in the past." };
  }

  if (!ctx.allowSameDayBooking && ctx.dateStr === todayLocal) {
    return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Same-day booking disabled." };
  }

  // Enforce max booking window
  const todayUtcNoon = zonedMinutesToUtcDate(todayLocal, 720, tz).getTime();
  const targetUtcNoon = zonedMinutesToUtcDate(ctx.dateStr, 720, tz).getTime();
  const diffDays = Math.round((targetUtcNoon - todayUtcNoon) / 86_400_000);
  if (diffDays > ctx.maxBookingWindowDays) {
    return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Outside booking window." };
  }

  // Precedence 1: Emergency closure override
  const emergency = ctx.overrides.find((o) => o.date === ctx.dateStr && o.isEmergency);
  if (emergency) {
    if (emergency.isClosed || !emergency.openTime || !emergency.closeTime) {
      return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Emergency closure." };
    }
    return {
      isOpen: true,
      openMinutes: parseTimeToMinutes(emergency.openTime),
      closeMinutes: parseTimeToMinutes(emergency.closeTime),
    };
  }

  // Precedence 2: Non-emergency special hours override
  const override = ctx.overrides.find((o) => o.date === ctx.dateStr);
  if (override) {
    if (override.isClosed || !override.openTime || !override.closeTime) {
      return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Special closure." };
    }
    return {
      isOpen: true,
      openMinutes: parseTimeToMinutes(override.openTime),
      closeMinutes: parseTimeToMinutes(override.closeTime),
    };
  }

  // Precedence 3: Business holiday
  const monthDay = ctx.dateStr.slice(5);
  const holiday = ctx.holidays.find(
    (h) => h.date === ctx.dateStr || (h.isRecurring && h.date.slice(5) === monthDay)
  );
  if (holiday?.isClosed) {
    return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Holiday closure." };
  }

  // Precedence 4: Regular weekly business hours
  const dow = getDayOfWeekInZone(ctx.dateStr);
  const regular = ctx.weeklyHours.find((w) => w.dayOfWeek === dow);
  if (!regular || !regular.isOpen) {
    return { isOpen: false, openMinutes: 0, closeMinutes: 0, reason: "Salon closed." };
  }

  return {
    isOpen: true,
    openMinutes: parseTimeToMinutes(regular.openTime),
    closeMinutes: parseTimeToMinutes(regular.closeTime),
  };
}

function isStaffAvailableForInterval(
  staff: EngineStaffInput,
  serviceId: string,
  dateStr: string,
  openMinutes: number,
  closeMinutes: number,
  occStartUtc: Date,
  occEndUtc: Date,
  activeHolds: { staffId: string | null; startAt: Date; endAt: Date; expiresAt: Date }[],
  nowUtc: Date,
  tz: string
): boolean {
  if (!staff.isActive || !staff.isApproved) return false;
  if (!staff.qualifiedServiceIds.includes(serviceId)) return false;

  const dow = getDayOfWeekInZone(dateStr);
  const shift = staff.weeklySchedules.find((s) => s.dayOfWeek === dow);
  if (!shift || !shift.isWorking) return false;

  const shiftStartMin = Math.max(openMinutes, parseTimeToMinutes(shift.startTime));
  const shiftEndMin = Math.min(closeMinutes, parseTimeToMinutes(shift.endTime));
  const shiftStartUtc = zonedMinutesToUtcDate(dateStr, shiftStartMin, tz).getTime();
  const shiftEndUtc = zonedMinutesToUtcDate(dateStr, shiftEndMin, tz).getTime();

  const startMs = occStartUtc.getTime();
  const endMs = occEndUtc.getTime();

  if (startMs < shiftStartUtc || endMs > shiftEndUtc) return false;

  // Check breaks
  for (const br of staff.breaks) {
    const matchesDay = br.date ? br.date === dateStr : br.dayOfWeek === dow;
    if (!matchesDay) continue;
    const brStart = zonedMinutesToUtcDate(dateStr, parseTimeToMinutes(br.startTime), tz).getTime();
    const brEnd = zonedMinutesToUtcDate(dateStr, parseTimeToMinutes(br.endTime), tz).getTime();
    if (intervalsOverlap(startMs, endMs, brStart, brEnd)) return false;
  }

  // Check approved time off
  for (const off of staff.timeOff) {
    if (intervalsOverlap(startMs, endMs, off.startAt.getTime(), off.endAt.getTime())) {
      return false;
    }
  }

  // Check active reservations
  for (const res of staff.occupiedReservations) {
    if (intervalsOverlap(startMs, endMs, res.startAt.getTime(), res.endAt.getTime())) {
      return false;
    }
  }

  // Check non-expired active holds
  const nowMs = nowUtc.getTime();
  for (const hold of activeHolds) {
    if (hold.expiresAt.getTime() <= nowMs) continue;
    if (hold.staffId && hold.staffId !== staff.id) continue;
    if (intervalsOverlap(startMs, endMs, hold.startAt.getTime(), hold.endAt.getTime())) {
      return false;
    }
  }

  return true;
}

function areResourcesAvailable(
  service: EngineServiceInput,
  resources: EngineResourceInput[],
  occStartUtc: Date,
  occEndUtc: Date
): boolean {
  const startMs = occStartUtc.getTime();
  const endMs = occEndUtc.getTime();

  for (const req of service.requiredResources) {
    const resource = resources.find((r) => r.id === req.resourceId && r.isActive);
    if (!resource) return false;

    let used = 0;
    for (const res of resource.occupiedReservations) {
      if (intervalsOverlap(startMs, endMs, res.startAt.getTime(), res.endAt.getTime())) {
        used += res.quantity;
      }
    }
    if (used + req.quantity > resource.capacity) return false;
  }

  return true;
}

function rankCandidateStaff(
  candidates: EngineStaffInput[],
  strategy: AssignmentStrategy
): EngineStaffInput[] {
  const copy = [...candidates];
  if (strategy === "ADMIN_PRIORITY") {
    return copy.sort((a, b) => a.priorityOrder - b.priorityOrder);
  }
  if (strategy === "LEAST_OCCUPIED" || strategy === "BALANCED_WORKLOAD") {
    return copy.sort((a, b) => {
      const aMinutes = a.occupiedReservations.reduce(
        (sum, r) => sum + (r.endAt.getTime() - r.startAt.getTime()),
        0
      );
      const bMinutes = b.occupiedReservations.reduce(
        (sum, r) => sum + (r.endAt.getTime() - r.startAt.getTime()),
        0
      );
      if (aMinutes !== bMinutes) return aMinutes - bMinutes;
      return a.priorityOrder - b.priorityOrder;
    });
  }
  return copy;
}

/**
 * Computes all genuinely bookable appointment slots for a given date and ordered list of services.
 * Never returns slots for unconfigured/draft services or when no eligible staff/resources exist.
 */
export function calculateDailyAvailableSlots(params: {
  ctx: EngineBusinessDayContext;
  services: EngineServiceInput[];
  staffList: EngineStaffInput[];
  resources: EngineResourceInput[];
  preferredStaffId?: string | null; // null/undefined = Any Available Specialist
}): AvailableSlot[] {
  const { ctx, services, staffList, resources, preferredStaffId } = params;
  const tz = ctx.timeZone ?? SALON_TIME_ZONE;

  if (services.length === 0) return [];

  // Enforce strict service configuration check (Section 44 Test 16)
  for (const svc of services) {
    if (
      !svc.isActive ||
      svc.isDraft ||
      !svc.onlineBookingEnabled ||
      svc.durationMinutes === null ||
      svc.durationMinutes <= 0 ||
      svc.priceCents === null
    ) {
      return [];
    }
  }

  const window = resolveOperatingWindowForDate(ctx);
  if (!window.isOpen) return [];

  const minAdvanceMs =
    Math.max(
      ctx.minBookingNoticeMinutes,
      ...services.map((s) => s.minAdvanceMinutes ?? 0)
    ) * 60_000;
  const earliestAllowedStartMs = ctx.nowUtc.getTime() + minAdvanceMs;

  const candidatePool = preferredStaffId
    ? staffList.filter((s) => s.id === preferredStaffId)
    : rankCandidateStaff(staffList, ctx.assignmentStrategy);

  if (candidatePool.length === 0) return [];

  const slots: AvailableSlot[] = [];

  for (
    let startMin = window.openMinutes;
    startMin < window.closeMinutes;
    startMin += ctx.slotIntervalMinutes
  ) {
    const firstStartUtc = zonedMinutesToUtcDate(ctx.dateStr, startMin, tz);
    if (firstStartUtc.getTime() < earliestAllowedStartMs) continue;

    // Sequentially allocate all selected services starting from `startMin`
    let cursorMinutes = startMin;
    let feasible = true;
    let minRemainingCapacity = Number.POSITIVE_INFINITY;
    const allocatedSegments: AllocatedSegment[] = [];

    for (const svc of services) {
      const prep = svc.prepBufferMinutes;
      const cleanup = svc.cleanupBufferMinutes;
      const baseDur = svc.durationMinutes!;

      let assignedStaff: EngineStaffInput | null = null;
      let segServiceStart = new Date();
      let segServiceEnd = new Date();
      let segOccStart = new Date();
      let segOccEnd = new Date();
      let availableStaffForService = 0;
      let minResourceRemainingForService = Number.POSITIVE_INFINITY;

      for (const staff of candidatePool) {
        const dur = staff.customDurations?.[svc.id] ?? baseDur;
        const occStartMin = cursorMinutes;
        const svcStartMin = occStartMin + prep;
        const svcEndMin = svcStartMin + dur;
        const occEndMin = svcEndMin + cleanup;

        if (occEndMin > window.closeMinutes) continue;

        const occStartUtc = zonedMinutesToUtcDate(ctx.dateStr, occStartMin, tz);
        const svcStartUtc = zonedMinutesToUtcDate(ctx.dateStr, svcStartMin, tz);
        const svcEndUtc = zonedMinutesToUtcDate(ctx.dateStr, svcEndMin, tz);
        const occEndUtc = zonedMinutesToUtcDate(ctx.dateStr, occEndMin, tz);

        const staffOk = isStaffAvailableForInterval(
          staff,
          svc.id,
          ctx.dateStr,
          window.openMinutes,
          window.closeMinutes,
          occStartUtc,
          occEndUtc,
          ctx.activeHolds,
          ctx.nowUtc,
          tz
        );
        if (!staffOk) continue;

        const resourcesOk = areResourcesAvailable(svc, resources, occStartUtc, occEndUtc);
        if (!resourcesOk) continue;

        availableStaffForService += 1;

        if (svc.requiredResources.length > 0) {
          for (const req of svc.requiredResources) {
            const resObj = resources.find((r) => r.id === req.resourceId && r.isActive);
            if (!resObj) {
              minResourceRemainingForService = 0;
              continue;
            }
            const usedQty = resObj.occupiedReservations
              .filter((r) =>
                intervalsOverlap(
                  r.startAt.getTime(),
                  r.endAt.getTime(),
                  occStartUtc.getTime(),
                  occEndUtc.getTime()
                )
              )
              .reduce((sum, r) => sum + r.quantity, 0);
            const remainingBatches = Math.floor(Math.max(0, resObj.capacity - usedQty) / req.quantity);
            minResourceRemainingForService = Math.min(minResourceRemainingForService, remainingBatches);
          }
        }

        if (!assignedStaff) {
          assignedStaff = staff;
          segServiceStart = svcStartUtc;
          segServiceEnd = svcEndUtc;
          segOccStart = occStartUtc;
          segOccEnd = occEndUtc;
          cursorMinutes = occEndMin;
        }
      }

      if (!assignedStaff) {
        feasible = false;
        break;
      }

      const segCap =
        minResourceRemainingForService === Number.POSITIVE_INFINITY
          ? availableStaffForService
          : Math.min(availableStaffForService, minResourceRemainingForService);
      minRemainingCapacity = Math.min(minRemainingCapacity, Math.max(1, segCap));

      allocatedSegments.push({
        serviceId: svc.id,
        staffId: assignedStaff.id,
        staffName: assignedStaff.name,
        serviceStartAt: segServiceStart,
        serviceEndAt: segServiceEnd,
        occupiedStartAt: segOccStart,
        occupiedEndAt: segOccEnd,
      });
    }

    if (!feasible || allocatedSegments.length === 0) continue;

    const lastSeg = allocatedSegments[allocatedSegments.length - 1];
    const totalEndMin =
      startMin +
      Math.round(
        (lastSeg.serviceEndAt.getTime() - allocatedSegments[0].serviceStartAt.getTime()) / 60_000
      );

    const period: AvailableSlot["period"] =
      startMin < 12 * 60 ? "morning" : startMin < 17 * 60 ? "afternoon" : "evening";

    slots.push({
      startMinutes: startMin,
      startTimeLabel: formatMinutes12Hour(startMin),
      endTimeLabel: formatMinutes12Hour(totalEndMin),
      period,
      startAtUtc: allocatedSegments[0].occupiedStartAt.toISOString(),
      endAtUtc: lastSeg.occupiedEndAt.toISOString(),
      remainingCapacity:
        minRemainingCapacity === Number.POSITIVE_INFINITY ? 1 : minRemainingCapacity,
      segments: allocatedSegments,
    });
  }

  return slots;
}

export function classifyCalendarDayStatus(
  ctx: EngineBusinessDayContext,
  slotsCount: number
): CalendarDayStatus {
  const window = resolveOperatingWindowForDate(ctx);
  if (!window.isOpen) return "gray";
  if (slotsCount === 0) return "red";
  if (slotsCount <= ctx.amberThresholdSlots) return "amber";
  return "green";
}
