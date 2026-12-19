import { describe, expect, it } from "vitest";
import {
  calculateDailyAvailableSlots,
  classifyCalendarDayStatus,
  resolveOperatingWindowForDate,
  type EngineBusinessDayContext,
  type EngineResourceInput,
  type EngineServiceInput,
  type EngineStaffInput,
} from "@/lib/booking/availability-engine";
import {
  formatTimeInZone,
  formatUsDateInZone,
  zonedMinutesToUtcDate,
} from "@/lib/booking/timezone";

const WEEKLY_HOURS = [
  { dayOfWeek: 0, isOpen: true, openTime: "10:00", closeTime: "19:00" }, // Sunday 10-7
  { dayOfWeek: 1, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  { dayOfWeek: 2, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  { dayOfWeek: 3, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  { dayOfWeek: 4, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  { dayOfWeek: 5, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  { dayOfWeek: 6, isOpen: true, openTime: "10:00", closeTime: "20:00" },
];

const SERVICES: Record<string, EngineServiceInput> = {
  haircut: {
    id: "svc-haircut",
    name: "Women's Haircut",
    durationMinutes: 45,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: 2500,
    isActive: true,
    isDraft: false,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
  brows: {
    id: "svc-brows",
    name: "Eyebrow Threading",
    durationMinutes: 15,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: 1000,
    isActive: true,
    isDraft: false,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
  waxing: {
    id: "svc-waxing",
    name: "Full Arms Waxing",
    durationMinutes: 30,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: 3000,
    isActive: true,
    isDraft: false,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
  blowdry: {
    id: "svc-blowdry",
    name: "Wash & Blow Dry",
    durationMinutes: 30,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: 3000,
    isActive: true,
    isDraft: false,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
  color: {
    id: "svc-color",
    name: "Hair Coloring",
    durationMinutes: 90,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: 5000,
    isActive: true,
    isDraft: false,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
  draftService: {
    id: "svc-draft",
    name: "Bridal Package",
    durationMinutes: null,
    prepBufferMinutes: 0,
    cleanupBufferMinutes: 0,
    priceCents: null,
    isActive: false,
    isDraft: true,
    onlineBookingEnabled: false,
    requiredResources: [],
  },
};

function makeStaff(overrides?: Partial<EngineStaffInput>): EngineStaffInput {
  return {
    id: "staff-1",
    name: "Triza",
    isActive: true,
    isApproved: true,
    priorityOrder: 1,
    qualifiedServiceIds: Object.keys(SERVICES).map((k) => SERVICES[k].id),
    weeklySchedules: WEEKLY_HOURS.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      isWorking: true,
      startTime: h.openTime,
      endTime: h.closeTime,
    })),
    breaks: [],
    timeOff: [],
    occupiedReservations: [],
    ...overrides,
  };
}

function makeCtx(dateStr: string, overrides?: Partial<EngineBusinessDayContext>): EngineBusinessDayContext {
  // Set nowUtc to 08:00 AM ET on the prior day so minBookingNotice doesn't block morning slots
  return {
    dateStr,
    timeZone: "America/New_York",
    nowUtc: zonedMinutesToUtcDate("2026-06-01", 480),
    slotIntervalMinutes: 15,
    minBookingNoticeMinutes: 60,
    maxBookingWindowDays: 60,
    allowSameDayBooking: true,
    amberThresholdSlots: 3,
    assignmentStrategy: "BALANCED_WORKLOAD",
    weeklyHours: WEEKLY_HOURS,
    holidays: [],
    overrides: [],
    activeHolds: [],
    ...overrides,
  };
}

describe("Triza's Beauty Salon — Availability & Scheduling Engine", () => {
  // 1. Monday-Saturday latest slot: Women's Haircut (45m) -> 7:15 PM
  it("1. enforces 7:15 PM latest start for Women's Haircut (45m) on Mon-Sat", () => {
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"), // Monday
      services: [SERVICES.haircut],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots[0]?.startTimeLabel).toBe("10:00 AM");
    expect(slots[slots.length - 1]?.startTimeLabel).toBe("7:15 PM");
  });

  // 2. Sunday latest slot: Women's Haircut (45m) -> 6:15 PM
  it("2. enforces 6:15 PM latest start for Women's Haircut (45m) on Sunday", () => {
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-14"), // Sunday
      services: [SERVICES.haircut],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots[slots.length - 1]?.startTimeLabel).toBe("6:15 PM");
  });

  // 3. Eyebrow Threading (15m): Mon-Sat 7:45 PM, Sun 6:45 PM
  it("3. enforces 7:45 PM (Mon-Sat) and 6:45 PM (Sun) for Eyebrow Threading (15m)", () => {
    const monSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.brows],
      staffList: [makeStaff()],
      resources: [],
    });
    const sunSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-14"),
      services: [SERVICES.brows],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(monSlots[monSlots.length - 1]?.startTimeLabel).toBe("7:45 PM");
    expect(sunSlots[sunSlots.length - 1]?.startTimeLabel).toBe("6:45 PM");
  });

  // 4. Full Arms Waxing (30m): Mon-Sat 7:30 PM, Sun 6:30 PM
  it("4. enforces 7:30 PM (Mon-Sat) and 6:30 PM (Sun) for Full Arms Waxing (30m)", () => {
    const satSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-13"), // Saturday
      services: [SERVICES.waxing],
      staffList: [makeStaff()],
      resources: [],
    });
    const sunSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-14"),
      services: [SERVICES.waxing],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(satSlots[satSlots.length - 1]?.startTimeLabel).toBe("7:30 PM");
    expect(sunSlots[sunSlots.length - 1]?.startTimeLabel).toBe("6:30 PM");
  });

  // 5. Wash & Blow Dry (30m): Mon-Sat 7:30 PM, Sun 6:30 PM
  it("5. enforces 7:30 PM (Mon-Sat) and 6:30 PM (Sun) for Wash & Blow Dry (30m)", () => {
    const tueSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-16"),
      services: [SERVICES.blowdry],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(tueSlots[tueSlots.length - 1]?.startTimeLabel).toBe("7:30 PM");
  });

  // 6. Hair Coloring (90m): Mon-Sat 6:30 PM, Sun 5:30 PM
  it("6. enforces 6:30 PM (Mon-Sat) and 5:30 PM (Sun) for Hair Coloring (90m)", () => {
    const friSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-19"),
      services: [SERVICES.color],
      staffList: [makeStaff()],
      resources: [],
    });
    const sunSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-14"),
      services: [SERVICES.color],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(friSlots[friSlots.length - 1]?.startTimeLabel).toBe("6:30 PM");
    expect(sunSlots[sunSlots.length - 1]?.startTimeLabel).toBe("5:30 PM");
  });

  // 7. Prep & cleanup buffers occupy staff beyond treatment finish time
  it("7. respects prep and cleanup buffers when blocking staff", () => {
    const bufferedHaircut: EngineServiceInput = {
      ...SERVICES.haircut,
      cleanupBufferMinutes: 15,
    };
    const staff = makeStaff({
      occupiedReservations: [
        {
          startAt: zonedMinutesToUtcDate("2026-06-15", 660), // 11:00 AM
          endAt: zonedMinutesToUtcDate("2026-06-15", 720), // 12:00 PM (45m + 15m cleanup)
        },
      ],
    });
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [bufferedHaircut],
      staffList: [staff],
      resources: [],
    });
    const labels = slots.map((s) => s.startTimeLabel);
    expect(labels).not.toContain("11:00 AM");
    expect(labels).not.toContain("11:45 AM");
    expect(labels).toContain("12:00 PM");
    expect(labels[labels.length - 1]).toBe("7:00 PM"); // 7:00 + 45 + 15 = 8:00 PM
  });

  // 8. Half-open intervals allow back-to-back booking at 12:00 PM when previous ends at 12:00 PM
  it("8. uses half-open intervals [start, end) so 12:00 PM is open after 11:00-12:00 reservation", () => {
    const staff = makeStaff({
      occupiedReservations: [
        {
          startAt: zonedMinutesToUtcDate("2026-06-15", 660),
          endAt: zonedMinutesToUtcDate("2026-06-15", 720),
        },
      ],
    });
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.brows],
      staffList: [staff],
      resources: [],
    });
    expect(slots.some((s) => s.startTimeLabel === "12:00 PM")).toBe(true);
    expect(slots.some((s) => s.startTimeLabel === "11:45 AM")).toBe(false);
  });

  // 9. Multi-service sequential duration (15 + 45 + 30 = 90 min -> latest Mon-Sat 6:30 PM)
  it("9. computes combined sequential duration for multi-service appointments", () => {
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.brows, SERVICES.haircut, SERVICES.blowdry],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots[slots.length - 1]?.startTimeLabel).toBe("6:30 PM");
  });

  // 10. Staff breaks exclude overlapping slots
  it("10. excludes slots overlapping staff lunch breaks", () => {
    const staff = makeStaff({
      breaks: [{ dayOfWeek: 1, date: null, startTime: "13:00", endTime: "14:00" }],
    });
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.brows],
      staffList: [staff],
      resources: [],
    });
    const labels = slots.map((s) => s.startTimeLabel);
    expect(labels).not.toContain("1:00 PM");
    expect(labels).not.toContain("1:45 PM");
    expect(labels).toContain("2:00 PM");
  });

  // 11. Staff time-off blocks availability
  it("11. excludes slots during approved staff time off", () => {
    const staff = makeStaff({
      timeOff: [
        {
          startAt: zonedMinutesToUtcDate("2026-06-15", 600),
          endAt: zonedMinutesToUtcDate("2026-06-15", 1200),
        },
      ],
    });
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.brows],
      staffList: [staff],
      resources: [],
    });
    expect(slots).toHaveLength(0);
  });

  // 12. Holidays & emergency closures close the salon
  it("12. closes salon on configured holidays and emergency overrides", () => {
    const holidayWin = resolveOperatingWindowForDate(
      makeCtx("2026-07-04", {
        holidays: [{ date: "2026-07-04", isRecurring: true, isClosed: true }],
      })
    );
    expect(holidayWin.isOpen).toBe(false);

    const emergencyWin = resolveOperatingWindowForDate(
      makeCtx("2026-06-15", {
        overrides: [
          {
            date: "2026-06-15",
            isEmergency: true,
            isClosed: true,
            openTime: null,
            closeTime: null,
          },
        ],
      })
    );
    expect(emergencyWin.isOpen).toBe(false);
  });

  // 13. Resource capacity limits prevent overbooking
  it("13. enforces salon resource capacity limits", () => {
    const facialRoom: EngineResourceInput = {
      id: "res-room-1",
      capacity: 1,
      isActive: true,
      occupiedReservations: [
        {
          startAt: zonedMinutesToUtcDate("2026-06-15", 600),
          endAt: zonedMinutesToUtcDate("2026-06-15", 660),
          quantity: 1,
        },
      ],
    };
    const facialService: EngineServiceInput = {
      ...SERVICES.waxing,
      requiredResources: [{ resourceId: "res-room-1", quantity: 1 }],
    };
    const staff1 = makeStaff({ id: "s1", name: "Staff 1" });
    const staff2 = makeStaff({ id: "s2", name: "Staff 2" });

    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [facialService],
      staffList: [staff1, staff2],
      resources: [facialRoom],
    });
    expect(slots.some((s) => s.startTimeLabel === "10:00 AM")).toBe(false);
    expect(slots.some((s) => s.startTimeLabel === "11:00 AM")).toBe(true);
  });

  // 14. Active holds block slots while expired holds do not
  it("14. blocks active temporary holds and ignores expired holds", () => {
    const now = zonedMinutesToUtcDate("2026-06-01", 480);
    const ctx = makeCtx("2026-06-15", {
      nowUtc: now,
      activeHolds: [
        {
          staffId: "staff-1",
          startAt: zonedMinutesToUtcDate("2026-06-15", 600),
          endAt: zonedMinutesToUtcDate("2026-06-15", 615),
          expiresAt: new Date(now.getTime() + 60_000), // active
        },
        {
          staffId: "staff-1",
          startAt: zonedMinutesToUtcDate("2026-06-15", 615),
          endAt: zonedMinutesToUtcDate("2026-06-15", 630),
          expiresAt: new Date(now.getTime() - 1_000), // expired
        },
      ],
    });
    const slots = calculateDailyAvailableSlots({
      ctx,
      services: [SERVICES.brows],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots.some((s) => s.startTimeLabel === "10:00 AM")).toBe(false);
    expect(slots.some((s) => s.startTimeLabel === "10:15 AM")).toBe(true);
  });

  // 15. Draft or unconfigured services never return fake slots
  it("15. returns zero slots for draft or unconfigured services", () => {
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [SERVICES.draftService],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots).toHaveLength(0);
  });

  // 16. Minimum advance notice excludes slots too close to current time
  it("16. enforces minimum booking notice in America/New_York", () => {
    const slots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15", {
        nowUtc: zonedMinutesToUtcDate("2026-06-15", 600), // 10:00 AM same day
        minBookingNoticeMinutes: 60,
      }),
      services: [SERVICES.brows],
      staffList: [makeStaff()],
      resources: [],
    });
    expect(slots[0]?.startTimeLabel).toBe("11:00 AM");
  });

  // 17. Calendar status classification (green / amber / red / gray)
  it("17. classifies calendar days as green, amber, red, or gray accurately", () => {
    const baseCtx = makeCtx("2026-06-15");
    expect(classifyCalendarDayStatus(baseCtx, 10)).toBe("green");
    expect(classifyCalendarDayStatus(baseCtx, 2)).toBe("amber");
    expect(classifyCalendarDayStatus(baseCtx, 0)).toBe("red");
    expect(
      classifyCalendarDayStatus(
        makeCtx("2026-05-01", { nowUtc: zonedMinutesToUtcDate("2026-06-01", 480) }),
        10
      )
    ).toBe("gray");
  });

  // 18. DST / IANA timezone conversion in America/New_York
  it("18. handles EST (winter) and EDT (summer) in America/New_York accurately", () => {
    const winterDate = zonedMinutesToUtcDate("2026-01-15", 600); // 10:00 AM EST (-05:00)
    const summerDate = zonedMinutesToUtcDate("2026-07-15", 600); // 10:00 AM EDT (-04:00)
    expect(formatTimeInZone(winterDate)).toBe("10:00 AM");
    expect(formatTimeInZone(summerDate)).toBe("10:00 AM");
    expect(formatUsDateInZone(winterDate)).toBe("01/15/2026");
    expect(winterDate.getUTCHours()).toBe(15);
    expect(summerDate.getUTCHours()).toBe(14);
  });

  // 19. Real-time capacity decrement (5 seats & 5 staff -> 5, 4, 3, 2, 1, 0)
  it("19. decrements remainingCapacity from 5 down to 0 (fully booked) as overlapping reservations fill", () => {
    const chairs: EngineResourceInput = {
      id: "res-chairs",
      capacity: 5,
      isActive: true,
      occupiedReservations: [],
    };
    const hairSvc: EngineServiceInput = {
      ...SERVICES.haircut,
      requiredResources: [{ resourceId: "res-chairs", quantity: 1 }],
    };
    const team = [1, 2, 3, 4, 5].map((n) => makeStaff({ id: `s-${n}`, name: `Stylist ${n}` }));
    const start10 = zonedMinutesToUtcDate("2026-06-15", 600);
    const end1045 = zonedMinutesToUtcDate("2026-06-15", 645);

    for (let booked = 0; booked <= 5; booked++) {
      const currentTeam = team.map((s, idx) =>
        idx < booked ? { ...s, occupiedReservations: [{ startAt: start10, endAt: end1045 }] } : s
      );
      const currentChairs: EngineResourceInput = {
        ...chairs,
        occupiedReservations:
          booked > 0 ? [{ startAt: start10, endAt: end1045, quantity: booked }] : [],
      };
      const slots = calculateDailyAvailableSlots({
        ctx: makeCtx("2026-06-15"),
        services: [hairSvc],
        staffList: currentTeam,
        resources: [currentChairs],
      });
      const slot10 = slots.find((s) => s.startTimeLabel === "10:00 AM");
      if (booked < 5) {
        expect(slot10?.remainingCapacity).toBe(5 - booked);
      } else {
        expect(slot10).toBeUndefined();
      }
    }
  }, 15000);

  // 20. Single appointment only blocks its own interval on that date, never other dates or open slots
  it("20. keeps other dates and non-overlapping slots green when one appointment exists", () => {
    const staff = makeStaff({
      occupiedReservations: [
        {
          startAt: zonedMinutesToUtcDate("2026-06-15", 690), // 11:30 AM
          endAt: zonedMinutesToUtcDate("2026-06-15", 855), // 2:15 PM
        },
      ],
    });

    const ctxDay1 = makeCtx("2026-06-15");
    const slotsDay1 = calculateDailyAvailableSlots({
      ctx: ctxDay1,
      services: [SERVICES.haircut],
      staffList: [staff],
      resources: [],
    });
    const statusDay1 = classifyCalendarDayStatus(ctxDay1, slotsDay1.length);
    expect(statusDay1).toBe("green");
    expect(slotsDay1.some((s) => s.startTimeLabel === "10:00 AM")).toBe(true);
    expect(slotsDay1.some((s) => s.startTimeLabel === "11:30 AM")).toBe(false);
    expect(slotsDay1.some((s) => s.startTimeLabel === "2:15 PM")).toBe(true);

    const ctxDay2 = makeCtx("2026-06-16");
    const slotsDay2 = calculateDailyAvailableSlots({
      ctx: ctxDay2,
      services: [SERVICES.haircut],
      staffList: [staff],
      resources: [],
    });
    const statusDay2 = classifyCalendarDayStatus(ctxDay2, slotsDay2.length);
    expect(statusDay2).toBe("green");
    expect(slotsDay2.some((s) => s.startTimeLabel === "11:30 AM")).toBe(true);
  });

  // 21. Independent service/staff/resource remains unaffected when another service/resource is occupied
  it("21. keeps independent services with separate staff and resources available", () => {
    const start11 = zonedMinutesToUtcDate("2026-06-15", 660);
    const end1145 = zonedMinutesToUtcDate("2026-06-15", 705);

    const hairChair: EngineResourceInput = {
      id: "res-hair",
      capacity: 1,
      isActive: true,
      occupiedReservations: [{ startAt: start11, endAt: end1145, quantity: 1 }],
    };
    const browStation: EngineResourceInput = {
      id: "res-brows",
      capacity: 1,
      isActive: true,
      occupiedReservations: [],
    };
    const hairSvc: EngineServiceInput = {
      ...SERVICES.haircut,
      requiredResources: [{ resourceId: "res-hair", quantity: 1 }],
    };
    const browSvc: EngineServiceInput = {
      ...SERVICES.brows,
      requiredResources: [{ resourceId: "res-brows", quantity: 1 }],
    };

    const stylist = makeStaff({
      id: "stylist-1",
      qualifiedServiceIds: [hairSvc.id],
      occupiedReservations: [{ startAt: start11, endAt: end1145 }],
    });
    const browArtist = makeStaff({
      id: "brow-1",
      qualifiedServiceIds: [browSvc.id],
      occupiedReservations: [],
    });

    const browSlots = calculateDailyAvailableSlots({
      ctx: makeCtx("2026-06-15"),
      services: [browSvc],
      staffList: [stylist, browArtist],
      resources: [hairChair, browStation],
    });
    expect(browSlots.some((s) => s.startTimeLabel === "11:00 AM")).toBe(true);
  });
});
