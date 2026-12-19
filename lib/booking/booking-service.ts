import { AppointmentStatus, BookingSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  addDaysToDateStr,
  formatDateInZone,
  formatTimeInZone,
  formatUsDateInZone,
  SALON_TIME_ZONE,
  zonedMinutesToUtcDate,
} from "@/lib/booking/timezone";
import {
  calculateDailyAvailableSlots,
  classifyCalendarDayStatus,
  resolveOperatingWindowForDate,
  EngineBusinessDayContext,
  EngineResourceInput,
  EngineServiceInput,
  EngineStaffInput,
} from "@/lib/booking/availability-engine";
import { generateHighEntropyToken, generatePublicBookingRef, hashToken } from "@/lib/booking/auth";
import {
  emitAvailabilityChanged,
  getCachedAvailability,
  getCachedBookingContext,
  setCachedAvailability,
  setCachedBookingContext,
} from "@/lib/booking/events";

export class BookingError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode = 400
  ) {
    super(message);
  }
}

async function getPrimaryBookingContext() {
  const cached = getCachedBookingContext<{
    business: NonNullable<Awaited<ReturnType<typeof prisma.business.findFirst>>>;
    settings: NonNullable<
      NonNullable<
        Awaited<
          ReturnType<
            typeof prisma.business.findFirst<{
              include: { settings: true };
            }>
          >
        >
      >["settings"]
    >;
    location: NonNullable<
      Awaited<
        ReturnType<
          typeof prisma.location.findFirst<{
            include: { hours: true; holidays: true; overrides: true };
          }>
        >
      >
    >;
  }>();
  if (cached) return cached;

  const business = await prisma.business.findFirst({
    include: {
      settings: true,
      locations: {
        where: { isActive: true, isPrimary: true },
        include: {
          hours: true,
          holidays: true,
          overrides: true,
        },
      },
    },
  });

  if (!business || !business.settings || business.locations.length === 0) {
    throw new BookingError(
      "SALON_NOT_CONFIGURED",
      "Online appointments are temporarily unavailable. Please call the salon.",
      503
    );
  }

  const resolved = {
    business,
    settings: business.settings,
    location: business.locations[0],
  };
  setCachedBookingContext(resolved);
  return resolved;
}

async function loadSchedulingInputsForDay(
  locationId: string,
  dateStr: string,
  timeZone: string,
  serviceIds: string[],
  variationMap: Record<string, string | undefined> = {},
  db: Prisma.TransactionClient | typeof prisma = prisma
) {
  const dayStartUtc = zonedMinutesToUtcDate(dateStr, 0, timeZone);
  const dayEndUtc = zonedMinutesToUtcDate(addDaysToDateStr(dateStr, 1), 0, timeZone);
  return loadSchedulingInputsForRange(
    locationId,
    dayStartUtc,
    dayEndUtc,
    serviceIds,
    variationMap,
    db
  );
}

async function loadSchedulingInputsForRange(
  locationId: string,
  dayStartUtc: Date,
  dayEndUtc: Date,
  serviceIds: string[],
  variationMap: Record<string, string | undefined> = {},
  db: Prisma.TransactionClient | typeof prisma = prisma
) {
  const nowUtc = new Date();

  const [servicesRaw, staffRaw, resourcesRaw, activeHolds] = await Promise.all([
    db.service.findMany({
      where: { id: { in: serviceIds } },
      include: {
        variations: true,
        resourceLinks: true,
      },
    }),
    db.staff.findMany({
      where: { locationId, isActive: true, isApproved: true },
      include: {
        services: true,
        schedules: true,
        breaks: true,
        timeOff: {
          where: {
            isApproved: true,
            startAt: { lt: dayEndUtc },
            endAt: { gt: dayStartUtc },
          },
        },
        reservations: {
          where: {
            isActive: true,
            startAt: { lt: dayEndUtc },
            endAt: { gt: dayStartUtc },
          },
        },
      },
    }),
    db.resource.findMany({
      where: { locationId, isActive: true },
      include: {
        reservations: {
          where: {
            isActive: true,
            startAt: { lt: dayEndUtc },
            endAt: { gt: dayStartUtc },
          },
        },
      },
    }),
    db.appointmentHold.findMany({
      where: {
        locationId,
        isReleased: false,
        expiresAt: { gt: nowUtc },
        startAt: { lt: dayEndUtc },
        endAt: { gt: dayStartUtc },
      },
    }),
  ]);

  // Preserve requested service order
  const orderedServices: EngineServiceInput[] = [];
  let totalPriceCents = 0;

  for (const id of serviceIds) {
    const svc = servicesRaw.find((s) => s.id === id);
    if (!svc) {
      throw new BookingError("INVALID_SERVICE", "One or more selected services were not found.", 404);
    }

    const variationId = variationMap[svc.id];
    const variation = variationId
      ? svc.variations.find((v) => v.id === variationId && v.isActive)
      : undefined;

    const effectivePrice =
      svc.priceCents !== null ? svc.priceCents + (variation?.priceDeltaCents ?? 0) : null;
    const effectiveDuration =
      svc.durationMinutes !== null ? svc.durationMinutes + (variation?.durationDelta ?? 0) : null;

    if (effectivePrice !== null) totalPriceCents += effectivePrice;

    orderedServices.push({
      id: svc.id,
      name: svc.name,
      durationMinutes: effectiveDuration,
      prepBufferMinutes: svc.prepBufferMinutes,
      cleanupBufferMinutes: svc.cleanupBufferMinutes,
      priceCents: effectivePrice,
      isActive: svc.isActive,
      isDraft: svc.isDraft,
      onlineBookingEnabled: svc.onlineBookingEnabled,
      minAdvanceMinutes: svc.minAdvanceMinutes,
      requiredResources: svc.resourceLinks.map((rl) => ({
        resourceId: rl.resourceId,
        quantity: rl.quantity,
      })),
    });
  }

  const staffList: EngineStaffInput[] = staffRaw.map((st) => ({
    id: st.id,
    name: st.name,
    isActive: st.isActive,
    isApproved: st.isApproved,
    priorityOrder: st.priorityOrder,
    qualifiedServiceIds: st.services.map((link) => link.serviceId),
    customDurations: Object.fromEntries(
      st.services
        .filter((link) => link.customDurationMinutes !== null)
        .map((link) => [link.serviceId, link.customDurationMinutes!])
    ),
    weeklySchedules: st.schedules,
    breaks: st.breaks,
    timeOff: st.timeOff.map((t) => ({ startAt: t.startAt, endAt: t.endAt })),
    occupiedReservations: st.reservations.map((r) => ({ startAt: r.startAt, endAt: r.endAt })),
  }));

  const resources: EngineResourceInput[] = resourcesRaw.map((res) => ({
    id: res.id,
    capacity: res.capacity,
    isActive: res.isActive,
    occupiedReservations: res.reservations.map((r) => ({
      startAt: r.startAt,
      endAt: r.endAt,
      quantity: r.quantity,
    })),
  }));

  return {
    nowUtc,
    orderedServices,
    totalPriceCents,
    staffList,
    resources,
    activeHolds,
  };
}

export async function getDateAvailability(params: {
  dateStr: string;
  serviceIds: string[];
  preferredStaffId?: string | null;
  variationMap?: Record<string, string | undefined>;
}) {
  const cacheKey = `day|${params.dateStr}|${params.serviceIds.join(",")}|${params.preferredStaffId ?? "any"}|${JSON.stringify(params.variationMap ?? {})}`;
  const cached = getCachedAvailability<{
    publicBookingEnabled: boolean;
    timeZone: string;
    slots: ReturnType<typeof calculateDailyAvailableSlots>;
    status: "green" | "amber" | "red" | "gray";
    message?: string;
  }>(cacheKey);
  if (cached) return cached;

  const { business, settings, location } = await getPrimaryBookingContext();

  if (!settings.publicBookingEnabled) {
    return {
      publicBookingEnabled: false,
      timeZone: business.timeZone,
      slots: [],
      status: "gray" as const,
      message: "Online booking is currently pending administrator activation. Please call the salon.",
    };
  }

  const inputs = await loadSchedulingInputsForDay(
    location.id,
    params.dateStr,
    business.timeZone,
    params.serviceIds,
    params.variationMap
  );

  const ctx: EngineBusinessDayContext = {
    dateStr: params.dateStr,
    timeZone: business.timeZone,
    nowUtc: inputs.nowUtc,
    slotIntervalMinutes: settings.slotIntervalMinutes,
    minBookingNoticeMinutes: settings.minBookingNoticeMinutes,
    maxBookingWindowDays: settings.maxBookingWindowDays,
    allowSameDayBooking: settings.allowSameDayBooking,
    amberThresholdSlots: settings.amberThresholdSlots,
    assignmentStrategy: settings.staffAssignmentStrategy,
    weeklyHours: location.hours,
    holidays: location.holidays,
    overrides: location.overrides,
    activeHolds: inputs.activeHolds,
  };

  const slots = calculateDailyAvailableSlots({
    ctx,
    services: inputs.orderedServices,
    staffList: inputs.staffList,
    resources: inputs.resources,
    preferredStaffId: params.preferredStaffId,
  });

  const payload = {
    publicBookingEnabled: true,
    timeZone: business.timeZone,
    slots,
    status: classifyCalendarDayStatus(ctx, slots.length),
  };
  setCachedAvailability(cacheKey, payload);
  return payload;
}

export async function getMonthlyAvailability(params: {
  year: number;
  month: number; // 1..12
  serviceIds: string[];
  preferredStaffId?: string | null;
}) {
  const cacheKey = `month|${params.year}-${params.month}|${params.serviceIds.join(",")}|${params.preferredStaffId ?? "any"}`;
  const cached = getCachedAvailability<{
    publicBookingEnabled: boolean;
    timeZone: string;
    days: { date: string; status: "green" | "amber" | "red" | "gray"; slotsCount: number }[];
    slotsByDate: Record<
      string,
      {
        startMinutes: number;
        startTimeLabel: string;
        endTimeLabel: string;
        period: "morning" | "afternoon" | "evening";
        remainingCapacity: number;
      }[]
    >;
  }>(cacheKey);
  if (cached) return cached;

  const { business, settings, location } = await getPrimaryBookingContext();
  const daysInMonth = new Date(Date.UTC(params.year, params.month, 0)).getUTCDate();

  if (!settings.publicBookingEnabled) {
    return {
      publicBookingEnabled: false,
      timeZone: business.timeZone,
      days: [] as { date: string; status: "gray"; slotsCount: number }[],
      slotsByDate: {},
    };
  }

  const firstDateStr = `${params.year}-${String(params.month).padStart(2, "0")}-01`;
  const lastDateStr = `${params.year}-${String(params.month).padStart(2, "0")}-${String(
    daysInMonth
  ).padStart(2, "0")}`;
  const rangeStartUtc = zonedMinutesToUtcDate(firstDateStr, 0, business.timeZone);
  const rangeEndUtc = zonedMinutesToUtcDate(addDaysToDateStr(lastDateStr, 1), 0, business.timeZone);

  const inputs = await loadSchedulingInputsForRange(
    location.id,
    rangeStartUtc,
    rangeEndUtc,
    params.serviceIds
  );

  const days: { date: string; status: "green" | "amber" | "red" | "gray"; slotsCount: number }[] =
    [];
  const slotsByDate: Record<
    string,
    {
      startMinutes: number;
      startTimeLabel: string;
      endTimeLabel: string;
      period: "morning" | "afternoon" | "evening";
      remainingCapacity: number;
    }[]
  > = {};

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${params.year}-${String(params.month).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`;

    const ctx: EngineBusinessDayContext = {
      dateStr,
      timeZone: business.timeZone,
      nowUtc: inputs.nowUtc,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      minBookingNoticeMinutes: settings.minBookingNoticeMinutes,
      maxBookingWindowDays: settings.maxBookingWindowDays,
      allowSameDayBooking: settings.allowSameDayBooking,
      amberThresholdSlots: settings.amberThresholdSlots,
      assignmentStrategy: settings.staffAssignmentStrategy,
      weeklyHours: location.hours,
      holidays: location.holidays,
      overrides: location.overrides,
      activeHolds: inputs.activeHolds,
    };

    const window = resolveOperatingWindowForDate(ctx);
    if (!window.isOpen) {
      days.push({ date: dateStr, status: "gray", slotsCount: 0 });
      continue;
    }

    const slots = calculateDailyAvailableSlots({
      ctx,
      services: inputs.orderedServices,
      staffList: inputs.staffList,
      resources: inputs.resources,
      preferredStaffId: params.preferredStaffId,
    });

    days.push({
      date: dateStr,
      status: classifyCalendarDayStatus(ctx, slots.length),
      slotsCount: slots.length,
    });

    slotsByDate[dateStr] = slots.map((s) => ({
      startMinutes: s.startMinutes,
      startTimeLabel: s.startTimeLabel,
      endTimeLabel: s.endTimeLabel,
      period: s.period,
      remainingCapacity: s.remainingCapacity,
    }));
  }

  const payload = {
    publicBookingEnabled: true,
    timeZone: business.timeZone,
    days,
    slotsByDate,
  };
  setCachedAvailability(cacheKey, payload);
  return payload;
}

export async function createTemporaryHold(params: {
  dateStr: string;
  startMinutes: number;
  serviceIds: string[];
  preferredStaffId?: string | null;
  variationMap?: Record<string, string | undefined>;
  sessionKey: string;
}) {
  const { business, settings, location } = await getPrimaryBookingContext();

  if (!settings.publicBookingEnabled) {
    throw new BookingError(
      "BOOKING_DISABLED",
      "Online appointments are temporarily unavailable. Please call the salon.",
      503
    );
  }

  if (params.serviceIds.length === 0 || params.serviceIds.length > settings.maxServicesPerBooking) {
    throw new BookingError(
      "INVALID_SERVICE_COUNT",
      `Please select between 1 and ${settings.maxServicesPerBooking} services.`,
      400
    );
  }

  // Release expired holds first
  const nowUtc = new Date();
  await prisma.appointmentHold.updateMany({
    where: { isReleased: false, expiresAt: { lte: nowUtc } },
    data: { isReleased: true },
  });

  // Enforce simultaneous hold limit per session
  const activeSessionHolds = await prisma.appointmentHold.count({
    where: {
      sessionKey: params.sessionKey,
      isReleased: false,
      expiresAt: { gt: nowUtc },
    },
  });
  if (activeSessionHolds >= settings.maxConcurrentHolds) {
    // Release oldest hold for this session so user can reselect cleanly without abuse
    const oldest = await prisma.appointmentHold.findFirst({
      where: { sessionKey: params.sessionKey, isReleased: false },
      orderBy: { createdAt: "asc" },
    });
    if (oldest) {
      await prisma.appointmentHold.update({
        where: { id: oldest.id },
        data: { isReleased: true },
      });
    }
  }

  const dayAvailability = await getDateAvailability({
    dateStr: params.dateStr,
    serviceIds: params.serviceIds,
    preferredStaffId: params.preferredStaffId,
    variationMap: params.variationMap,
  });

  const matchedSlot = dayAvailability.slots.find((s) => s.startMinutes === params.startMinutes);
  if (!matchedSlot) {
    throw new BookingError(
      "SLOT_UNAVAILABLE",
      "This appointment time is no longer available. Please select another time.",
      409
    );
  }

  const holdToken = generateHighEntropyToken(24);
  const expiresAt = new Date(Date.now() + settings.holdDurationMinutes * 60_000);

  const hold = await prisma.appointmentHold.create({
    data: {
      holdToken,
      locationId: location.id,
      staffId: matchedSlot.segments[0]?.staffId ?? null,
      sessionKey: params.sessionKey,
      payloadJson: JSON.stringify({
        dateStr: params.dateStr,
        startMinutes: params.startMinutes,
        serviceIds: params.serviceIds,
        preferredStaffId: params.preferredStaffId ?? null,
        variationMap: params.variationMap ?? {},
        segments: matchedSlot.segments,
      }),
      startAt: new Date(matchedSlot.startAtUtc),
      endAt: new Date(matchedSlot.endAtUtc),
      expiresAt,
    },
  });

  emitAvailabilityChanged("hold_created", params.dateStr);

  return {
    holdToken: hold.holdToken,
    expiresAt: hold.expiresAt.toISOString(),
    slot: matchedSlot,
    timeZone: business.timeZone,
  };
}

export async function confirmBookingFromHold(params: {
  holdToken: string;
  idempotencyKey: string;
  customer: {
    fullName: string;
    phone: string;
    email: string;
    notes?: string;
  };
  policyAccepted: boolean;
  source?: BookingSource;
  createdByUserId?: string;
}) {
  if (!params.policyAccepted) {
    throw new BookingError("POLICY_REQUIRED", "Please acknowledge the booking policy.", 400);
  }

  // Check idempotency record first
  const existingIdempotency = await prisma.idempotencyRecord.findUnique({
    where: { key: params.idempotencyKey },
  });
  if (existingIdempotency && existingIdempotency.expiresAt.getTime() > Date.now()) {
    return JSON.parse(existingIdempotency.responseJson);
  }

  const { business, settings, location } = await getPrimaryBookingContext();

  const hold = await prisma.appointmentHold.findUnique({
    where: { holdToken: params.holdToken },
  });

  if (!hold || hold.isReleased || hold.expiresAt.getTime() <= Date.now()) {
    throw new BookingError(
      "HOLD_EXPIRED",
      "Your reservation hold has expired. Please choose a new appointment time.",
      410
    );
  }

  const payload = JSON.parse(hold.payloadJson) as {
    dateStr: string;
    startMinutes: number;
    serviceIds: string[];
    preferredStaffId: string | null;
    variationMap: Record<string, string | undefined>;
  };

  const result = await prisma.$transaction(
    async (tx) => {
      const nowUtc = new Date();
      // Release any expired holds inside transaction
      await tx.appointmentHold.updateMany({
        where: { isReleased: false, expiresAt: { lte: nowUtc } },
        data: { isReleased: true },
      });

      // Mark current hold released so it cannot conflict with itself, then revalidate
      await tx.appointmentHold.update({
        where: { id: hold.id },
        data: { isReleased: true },
      });

      const inputs = await loadSchedulingInputsForDay(
        location.id,
        payload.dateStr,
        business.timeZone,
        payload.serviceIds,
        payload.variationMap,
        tx
      );

      const ctx: EngineBusinessDayContext = {
        dateStr: payload.dateStr,
        timeZone: business.timeZone,
        nowUtc,
        slotIntervalMinutes: settings.slotIntervalMinutes,
        minBookingNoticeMinutes: settings.minBookingNoticeMinutes,
        maxBookingWindowDays: settings.maxBookingWindowDays,
        allowSameDayBooking: settings.allowSameDayBooking,
        amberThresholdSlots: settings.amberThresholdSlots,
        assignmentStrategy: settings.staffAssignmentStrategy,
        weeklyHours: location.hours,
        holidays: location.holidays,
        overrides: location.overrides,
        activeHolds: inputs.activeHolds,
      };

      const freshSlots = calculateDailyAvailableSlots({
        ctx,
        services: inputs.orderedServices,
        staffList: inputs.staffList,
        resources: inputs.resources,
        preferredStaffId: payload.preferredStaffId,
      });

      const verifiedSlot = freshSlots.find((s) => s.startMinutes === payload.startMinutes);
      if (!verifiedSlot) {
        throw new BookingError(
          "SLOT_CONFLICT",
          "This appointment time is no longer available. Please select another time.",
          409
        );
      }

      // Upsert or find customer by email + phone without silently merging distinct people by name
      let customer = await tx.customer.findFirst({
        where: {
          email: params.customer.email.toLowerCase(),
          phone: params.customer.phone,
        },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            fullName: params.customer.fullName,
            phone: params.customer.phone,
            email: params.customer.email.toLowerCase(),
          },
        });
      }

      const startAt = new Date(verifiedSlot.startAtUtc);
      const endAt = new Date(verifiedSlot.endAtUtc);
      const totalDurationMinutes = Math.round((endAt.getTime() - startAt.getTime()) / 60_000);
      const initialStatus = settings.autoConfirmBookings
        ? AppointmentStatus.CONFIRMED
        : AppointmentStatus.PENDING_APPROVAL;

      const publicRef = generatePublicBookingRef();
      const rawManagementToken = generateHighEntropyToken(32);

      const appointment = await tx.appointment.create({
        data: {
          publicRef,
          locationId: location.id,
          customerId: customer.id,
          status: initialStatus,
          source: params.source ?? BookingSource.WEBSITE,
          startAt,
          endAt,
          totalDurationMinutes,
          totalPriceCents: inputs.totalPriceCents,
          customerNotes: params.customer.notes ?? null,
          policyAcceptedAt: nowUtc,
          createdByUserId: params.createdByUserId ?? null,
        },
      });

      for (const seg of verifiedSlot.segments) {
        const svc = inputs.orderedServices.find((s) => s.id === seg.serviceId)!;
        await tx.appointmentItem.create({
          data: {
            appointmentId: appointment.id,
            serviceId: svc.id,
            staffId: seg.staffId,
            serviceNameSnap: svc.name,
            priceCentsSnap: svc.priceCents ?? 0,
            durationMinSnap: svc.durationMinutes ?? 0,
            prepMinSnap: svc.prepBufferMinutes,
            cleanupMinSnap: svc.cleanupBufferMinutes,
            startAt: seg.serviceStartAt,
            endAt: seg.serviceEndAt,
          },
        });

        await tx.staffReservation.create({
          data: {
            appointmentId: appointment.id,
            staffId: seg.staffId,
            startAt: seg.occupiedStartAt,
            endAt: seg.occupiedEndAt,
            isActive: true,
          },
        });

        for (const reqRes of svc.requiredResources) {
          await tx.resourceReservation.create({
            data: {
              appointmentId: appointment.id,
              resourceId: reqRes.resourceId,
              quantity: reqRes.quantity,
              startAt: seg.occupiedStartAt,
              endAt: seg.occupiedEndAt,
              isActive: true,
            },
          });
        }
      }

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appointment.id,
          fromStatus: null,
          toStatus: initialStatus,
          changedBy: params.createdByUserId ?? "customer",
          note: "Appointment created via internal booking engine.",
        },
      });

      await tx.appointmentManagementToken.create({
        data: {
          appointmentId: appointment.id,
          tokenHash: hashToken(rawManagementToken),
          expiresAt: new Date(endAt.getTime() + 1000 * 60 * 60 * 24 * 30),
        },
      });

      await tx.paymentRecord.create({
        data: {
          appointmentId: appointment.id,
          amountCents: inputs.totalPriceCents,
          status: "UNPAID",
          method: "PAY_AT_SALON",
        },
      });

      await tx.notification.create({
        data: {
          type: "NEW_APPOINTMENT",
          title: `New Booking ${publicRef}`,
          message: `${customer.fullName} booked ${verifiedSlot.segments.length} service(s) for ${formatUsDateInZone(
            startAt,
            business.timeZone
          )} at ${formatTimeInZone(startAt, business.timeZone)}.`,
          entityId: appointment.id,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: params.createdByUserId ?? null,
          action: "APPOINTMENT_CREATED",
          entityType: "Appointment",
          entityId: appointment.id,
          detailJson: JSON.stringify({ publicRef, source: params.source ?? "WEBSITE" }),
        },
      });

      const responsePayload = {
        publicRef,
        managementToken: rawManagementToken,
        status: initialStatus,
        dateLabel: formatUsDateInZone(startAt, business.timeZone),
        startTimeLabel: formatTimeInZone(startAt, business.timeZone),
        endTimeLabel: formatTimeInZone(endAt, business.timeZone),
        totalDurationMinutes,
        totalPriceCents: inputs.totalPriceCents,
        timeZone: business.timeZone,
      };

      await tx.idempotencyRecord.create({
        data: {
          key: params.idempotencyKey,
          responseJson: JSON.stringify(responsePayload),
          statusCode: 201,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
        },
      });

      return responsePayload;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  emitAvailabilityChanged("booking_confirmed", payload.dateStr);

  return result;
}

export async function getAppointmentByToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.appointmentManagementToken.findUnique({
    where: { tokenHash },
    include: {
      appointment: {
        include: {
          location: true,
          customer: {
            select: { fullName: true, email: true, phone: true },
          },
          items: {
            include: {
              staff: { select: { id: true, name: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!record || record.revokedAt || record.expiresAt.getTime() <= Date.now()) {
    throw new BookingError("INVALID_TOKEN", "Appointment management link is invalid or expired.", 404);
  }

  return record.appointment;
}

export async function cancelAppointmentByToken(rawToken: string, reason?: string) {
  const appointment = await getAppointmentByToken(rawToken);
  if (appointment.status === "CANCELLED" || appointment.status === "COMPLETED") {
    throw new BookingError("INVALID_STATUS", "This appointment can no longer be cancelled.", 400);
  }

  const { settings } = await getPrimaryBookingContext();
  const hoursUntilStart = (appointment.startAt.getTime() - Date.now()) / 3_600_000;
  if (hoursUntilStart < settings.cancellationCutoffHours) {
    throw new BookingError(
      "CUTOFF_PASSED",
      `Online cancellations require at least ${settings.cancellationCutoffHours} hours notice. Please call the salon directly.`,
      400
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.appointment.update({
      where: { id: appointment.id },
      data: { status: "CANCELLED" },
    });

    await tx.staffReservation.updateMany({
      where: { appointmentId: appointment.id, isActive: true },
      data: { isActive: false },
    });

    await tx.resourceReservation.updateMany({
      where: { appointmentId: appointment.id, isActive: true },
      data: { isActive: false },
    });

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId: appointment.id,
        fromStatus: appointment.status,
        toStatus: "CANCELLED",
        changedBy: "customer",
        note: reason ?? "Cancelled by customer via management link.",
      },
    });

    await tx.notification.create({
      data: {
        type: "CANCELLED_APPOINTMENT",
        title: `Cancelled ${appointment.publicRef}`,
        message: `${appointment.customer.fullName} cancelled their appointment scheduled for ${formatDateInZone(
          appointment.startAt,
          SALON_TIME_ZONE
        )}.`,
        entityId: appointment.id,
      },
    });
  });

  emitAvailabilityChanged("booking_cancelled");

  return { ok: true, publicRef: appointment.publicRef };
}

export async function rescheduleAppointmentByToken(
  rawToken: string,
  newDateStr: string,
  newStartMinutes: number
) {
  const appointment = await getAppointmentByToken(rawToken);
  if (appointment.status === "CANCELLED" || appointment.status === "COMPLETED") {
    throw new BookingError("INVALID_STATUS", "This appointment cannot be rescheduled.", 400);
  }

  const { business, settings, location } = await getPrimaryBookingContext();
  const hoursUntilStart = (appointment.startAt.getTime() - Date.now()) / 3_600_000;
  if (hoursUntilStart < settings.reschedulingCutoffHours) {
    throw new BookingError(
      "CUTOFF_PASSED",
      `Online rescheduling requires at least ${settings.reschedulingCutoffHours} hours notice. Please call the salon.`,
      400
    );
  }

  const serviceIds = appointment.items.map((i) => i.serviceId);

  const rescheduled = await prisma.$transaction(
    async (tx) => {
      // Temporarily deactivate old reservations inside tx; if new validation fails, tx rolls back and preserves original!
      await tx.staffReservation.updateMany({
        where: { appointmentId: appointment.id },
        data: { isActive: false },
      });
      await tx.resourceReservation.updateMany({
        where: { appointmentId: appointment.id },
        data: { isActive: false },
      });

      const inputs = await loadSchedulingInputsForDay(
        location.id,
        newDateStr,
        business.timeZone,
        serviceIds,
        {},
        tx
      );

      const ctx: EngineBusinessDayContext = {
        dateStr: newDateStr,
        timeZone: business.timeZone,
        nowUtc: new Date(),
        slotIntervalMinutes: settings.slotIntervalMinutes,
        minBookingNoticeMinutes: settings.minBookingNoticeMinutes,
        maxBookingWindowDays: settings.maxBookingWindowDays,
        allowSameDayBooking: settings.allowSameDayBooking,
        amberThresholdSlots: settings.amberThresholdSlots,
        assignmentStrategy: settings.staffAssignmentStrategy,
        weeklyHours: location.hours,
        holidays: location.holidays,
        overrides: location.overrides,
        activeHolds: inputs.activeHolds,
      };

      const slots = calculateDailyAvailableSlots({
        ctx,
        services: inputs.orderedServices,
        staffList: inputs.staffList,
        resources: inputs.resources,
      });

      const newSlot = slots.find((s) => s.startMinutes === newStartMinutes);
      if (!newSlot) {
        throw new BookingError(
          "SLOT_UNAVAILABLE",
          "The requested new time is no longer available. Your original appointment remains unchanged.",
          409
        );
      }

      const startAt = new Date(newSlot.startAtUtc);
      const endAt = new Date(newSlot.endAtUtc);

      await tx.appointment.update({
        where: { id: appointment.id },
        data: { startAt, endAt },
      });

      await tx.appointmentItem.deleteMany({ where: { appointmentId: appointment.id } });

      for (const seg of newSlot.segments) {
        const svc = inputs.orderedServices.find((s) => s.id === seg.serviceId)!;
        await tx.appointmentItem.create({
          data: {
            appointmentId: appointment.id,
            serviceId: svc.id,
            staffId: seg.staffId,
            serviceNameSnap: svc.name,
            priceCentsSnap: svc.priceCents ?? 0,
            durationMinSnap: svc.durationMinutes ?? 0,
            prepMinSnap: svc.prepBufferMinutes,
            cleanupMinSnap: svc.cleanupBufferMinutes,
            startAt: seg.serviceStartAt,
            endAt: seg.serviceEndAt,
          },
        });
        await tx.staffReservation.create({
          data: {
            appointmentId: appointment.id,
            staffId: seg.staffId,
            startAt: seg.occupiedStartAt,
            endAt: seg.occupiedEndAt,
            isActive: true,
          },
        });
      }

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appointment.id,
          fromStatus: appointment.status,
          toStatus: appointment.status,
          changedBy: "customer",
          note: `Rescheduled to ${newDateStr} at ${newSlot.startTimeLabel}.`,
        },
      });

      await tx.notification.create({
        data: {
          type: "RESCHEDULED_APPOINTMENT",
          title: `Rescheduled ${appointment.publicRef}`,
          message: `${appointment.customer.fullName} rescheduled to ${newDateStr} at ${newSlot.startTimeLabel}.`,
          entityId: appointment.id,
        },
      });

      return {
        ok: true,
        publicRef: appointment.publicRef,
        dateLabel: formatUsDateInZone(startAt, business.timeZone),
        startTimeLabel: newSlot.startTimeLabel,
        endTimeLabel: newSlot.endTimeLabel,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  emitAvailabilityChanged("booking_rescheduled", newDateStr);
  return rescheduled;
}
