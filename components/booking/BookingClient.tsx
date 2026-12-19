"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  Search,
  Sparkles,
  User,
  AlertCircle,
} from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";

interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

interface CatalogService {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string | null;
  priceCents: number | null;
  priceType: "FIXED" | "STARTING_AT" | "CONSULTATION";
  durationMinutes: number | null;
  prepBufferMinutes: number;
  cleanupBufferMinutes: number;
  onlineBookingEnabled: boolean;
  staffLinks: { staffId: string; customDurationMinutes: number | null }[];
}

interface CatalogStaff {
  id: string;
  name: string;
  title?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  services: { serviceId: string; customDurationMinutes: number | null }[];
}

interface CatalogResponse {
  dbReady: boolean;
  publicBookingEnabled: boolean;
  timeZone: string;
  settings?: {
    maxServicesPerBooking: number;
    holdDurationMinutes: number;
    cancellationPolicyText: string;
    hoursProvisional: boolean;
  } | null;
  categories: CatalogCategory[];
  services: CatalogService[];
  staff: CatalogStaff[];
  error?: string;
}

interface DayAvailability {
  date: string;
  status: "green" | "amber" | "red" | "gray";
  slotsCount: number;
}

interface TimeSlot {
  startMinutes: number;
  endMinutes: number;
  startTimeLabel: string;
  endTimeLabel: string;
  period: "morning" | "afternoon" | "evening";
  remainingCapacity?: number;
}

interface BookingClientProps {
  initialCategory?: string;
  initialTreatment?: string;
  initialCatalog?: CatalogResponse;
}

const STAGES = [
  { num: 1, label: "Service" },
  { num: 2, label: "Specialist" },
  { num: 3, label: "Date & Time" },
  { num: 4, label: "Details" },
  { num: 5, label: "Confirm" },
] as const;

function formatPrice(cents: number | null, priceType: string) {
  if (cents === null) return "Consultation";
  const formatted = `$${(cents / 100).toFixed(2).replace(/\.00$/, "")}`;
  return priceType === "STARTING_AT" ? `From ${formatted}` : formatted;
}

function getOrCreateSessionKey(): string {
  if (typeof window === "undefined") return "server-session";
  const existing = window.sessionStorage.getItem("tbs_booking_session_key");
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.sessionStorage.setItem("tbs_booking_session_key", generated);
  return generated;
}

function getTodayNyDateStr(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function BookingClient({
  initialCategory,
  initialTreatment,
  initialCatalog,
}: BookingClientProps) {
  const router = useRouter();
  const stagePanelRef = useRef<HTMLDivElement>(null);
  const monthCacheRef = useRef<Map<string, DayAvailability[]>>(new Map());
  const daySlotsCacheRef = useRef<Map<string, TimeSlot[]>>(new Map());
  const selectedDateRef = useRef<string>("");

  const [loadingCatalog, setLoadingCatalog] = useState(!initialCatalog);
  const [catalog, setCatalog] = useState<CatalogResponse | null>(initialCatalog ?? null);
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Stage 1: Services
  const [activeCategoryId, setActiveCategoryId] = useState<string>(() => {
    if (!initialCategory || !initialCatalog?.categories) return "all";
    const normalizedCat =
      initialCategory === "eyebrows-eyelashes" ? "brows-lashes" : initialCategory;
    const matchedCat = initialCatalog.categories.find(
      (c) =>
        c.slug === initialCategory ||
        c.slug === normalizedCat ||
        c.name.toLowerCase() === initialCategory.toLowerCase()
    );
    return matchedCat?.id ?? "all";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    if (!initialTreatment || !initialCatalog?.services) return [];
    const matchedSvc = initialCatalog.services.find(
      (s) => s.name.toLowerCase() === initialTreatment.toLowerCase() || s.slug === initialTreatment
    );
    return matchedSvc ? [matchedSvc.id] : [];
  });

  // Stage 2: Specialist
  const [preferredStaffId, setPreferredStaffId] = useState<string | null>(null);

  // Stage 3: Date & Time
  const todayNy = useMemo(() => getTodayNyDateStr(), []);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [y, m] = todayNy.split("-").map(Number);
    return { year: y, month: m };
  });
  const [monthDays, setMonthDays] = useState<DayAvailability[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [monthError, setMonthError] = useState<string | null>(null);
  const [monthReloadToken, setMonthReloadToken] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string>("");
  selectedDateRef.current = selectedDate;
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [dayError, setDayError] = useState<string | null>(null);
  const [dayReloadToken, setDayReloadToken] = useState(0);
  const [periodFilter, setPeriodFilter] = useState<"all" | "morning" | "afternoon" | "evening">("all");
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Waitlist state
  const [showWaitlist, setShowWaitlist] = useState(false);
  const [waitlistTimePref, setWaitlistTimePref] = useState("Any");
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);

  // Stage 4 & 5: Hold + Customer Details
  const [holdToken, setHoldToken] = useState<string | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);
  const [creatingHold, setCreatingHold] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const bookingTopRef = useRef<HTMLDivElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const policyRef = useRef<HTMLInputElement>(null);

  const scrollToBookingTop = () => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      const container = bookingTopRef.current;
      if (!container) return;
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 96;
      const top = Math.max(
        0,
        container.getBoundingClientRect().top + window.scrollY - headerHeight - 16
      );
      window.scrollTo({
        top,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    });
  };

  const advanceToStage = (nextStage: 1 | 2 | 3 | 4 | 5) => {
    setStage(nextStage);
    scrollToBookingTop();
  };

  const focusInvalidField = (el: HTMLElement | null) => {
    if (!el || typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
    el.focus({ preventScroll: true });
  };

  // Load initial catalog only when not provided by SSR
  useEffect(() => {
    if (initialCatalog) return;
    let active = true;
    fetch("/api/booking/catalog")
      .then(async (res) => {
        const data = (await res.json()) as CatalogResponse;
        if (!active) return;
        setCatalog(data);
        if (initialCategory && data.categories) {
          const normalizedCat =
            initialCategory === "eyebrows-eyelashes" ? "brows-lashes" : initialCategory;
          const matchedCat = data.categories.find(
            (c) =>
              c.slug === initialCategory ||
              c.slug === normalizedCat ||
              c.name.toLowerCase() === initialCategory.toLowerCase()
          );
          if (matchedCat) setActiveCategoryId(matchedCat.id);
        }
        if (initialTreatment && data.services) {
          const matchedSvc = data.services.find(
            (s) => s.name.toLowerCase() === initialTreatment.toLowerCase() || s.slug === initialTreatment
          );
          if (matchedSvc) setSelectedServiceIds([matchedSvc.id]);
        }
      })
      .catch(() => {
        if (!active) return;
        setCatalog({
          dbReady: false,
          publicBookingEnabled: false,
          timeZone: "America/New_York",
          categories: [],
          services: [],
          staff: [],
          error: "Online appointments are temporarily unavailable. Please call the salon.",
        });
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, [initialCategory, initialTreatment, initialCatalog]);

  // Subtle GSAP transition on stage change (always clears inline props so clicks/opacity never get stuck)
  useEffect(() => {
    const el = stagePanelRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.killTweensOf(el);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "transform,opacity" }
      );
    }, stagePanelRef);
    return () => ctx.revert();
  }, [stage]);

  // Hold countdown timer
  useEffect(() => {
    if (!holdExpiresAt) {
      setHoldSecondsLeft(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000));
      setHoldSecondsLeft(diff);
      if (diff === 0 && stage >= 4) {
        setErrorMessage("Your temporary 5-minute reservation expired. Please select a time again.");
        setHoldToken(null);
        setHoldExpiresAt(null);
        setStage(3);
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [holdExpiresAt, stage]);

  const selectedServices = useMemo(() => {
    const services = catalog?.services ?? [];
    return selectedServiceIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is CatalogService => Boolean(s));
  }, [catalog, selectedServiceIds]);

  const totalDurationMinutes = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0),
    [selectedServices]
  );

  const totalPriceCents = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.priceCents ?? 0), 0),
    [selectedServices]
  );

  const eligibleStaff = useMemo(() => {
    const staffList = catalog?.staff ?? [];
    if (selectedServiceIds.length === 0) return staffList;
    return staffList.filter((member) =>
      selectedServiceIds.some((svcId) => member.services.some((link) => link.serviceId === svcId))
    );
  }, [catalog, selectedServiceIds]);

  const filteredServices = useMemo(() => {
    const services = catalog?.services ?? [];
    return services.filter((s) => {
      if (activeCategoryId !== "all" && s.categoryId !== activeCategoryId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [catalog, activeCategoryId, searchQuery]);

  // Prefetch monthly availability in Stage 2, and load/refresh in Stage 3 (never re-runs on date clicks)
  useEffect(() => {
    if ((stage !== 2 && stage !== 3) || selectedServiceIds.length === 0) return;
    const controller = new AbortController();
    const svcKey = selectedServiceIds.join(",");
    const staffKey = preferredStaffId ?? "any";
    const cacheKey = `${calendarMonth.year}-${calendarMonth.month}-${svcKey}-${staffKey}`;
    const cachedDays = monthCacheRef.current.get(cacheKey);

    if (stage === 3 && cachedDays) {
      setMonthDays(cachedDays);
      setMonthError(null);
      if (!selectedDateRef.current) {
        const firstAvail = cachedDays.find((d) => d.status === "green" || d.status === "amber");
        if (firstAvail) setSelectedDate(firstAvail.date);
      }
      setLoadingMonth(false);
    } else if (stage === 3) {
      setLoadingMonth(true);
      setMonthError(null);
    }

    const params = new URLSearchParams({
      mode: "month",
      year: String(calendarMonth.year),
      month: String(calendarMonth.month),
      serviceIds: svcKey,
    });
    if (preferredStaffId) params.set("staffId", preferredStaffId);

    fetch(`/api/booking/availability?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to load calendar availability.");
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (Array.isArray(data.days)) {
          setMonthError(null);
          monthCacheRef.current.set(cacheKey, data.days);
          if (data.slotsByDate && typeof data.slotsByDate === "object") {
            for (const [dateKey, daySlots] of Object.entries(data.slotsByDate)) {
              if (Array.isArray(daySlots)) {
                daySlotsCacheRef.current.set(`${dateKey}-${svcKey}-${staffKey}`, daySlots as TimeSlot[]);
              }
            }
          }
          if (stage === 3) {
            setMonthDays(data.days);
            if (!selectedDateRef.current) {
              const firstAvail = data.days.find(
                (d: DayAvailability) => d.status === "green" || d.status === "amber"
              );
              if (firstAvail) setSelectedDate(firstAvail.date);
            }
          }
        } else {
          throw new Error("Invalid calendar availability response.");
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (stage === 3 && !cachedDays) {
          setMonthDays([]);
          setMonthError(
            err instanceof Error ? err.message : "Unable to load calendar availability."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && stage === 3) setLoadingMonth(false);
      });

    return () => {
      controller.abort();
    };
  }, [stage, calendarMonth, selectedServiceIds, preferredStaffId, monthReloadToken]);

  // Load daily slots immediately from month-prefetched cache, then revalidate with AbortController
  useEffect(() => {
    if (stage !== 3 || !selectedDate || selectedServiceIds.length === 0) return;
    const controller = new AbortController();
    const svcKey = selectedServiceIds.join(",");
    const staffKey = preferredStaffId ?? "any";
    const dayCacheKey = `${selectedDate}-${svcKey}-${staffKey}`;
    const cachedDaySlots = daySlotsCacheRef.current.get(dayCacheKey);

    setSelectedSlot(null);
    setDayError(null);
    if (cachedDaySlots) {
      setSlots(cachedDaySlots);
      setLoadingSlots(false);
    } else {
      // Clear previous date's slots immediately so stale slots never appear for the new date
      setSlots([]);
      setLoadingSlots(true);
    }

    const params = new URLSearchParams({
      mode: "day",
      date: selectedDate,
      serviceIds: svcKey,
    });
    if (preferredStaffId) params.set("staffId", preferredStaffId);

    fetch(`/api/booking/availability?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to load available appointment times.");
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.slots)) {
          throw new Error("Invalid appointment times response.");
        }
        const freshSlots = data.slots;
        setDayError(null);
        daySlotsCacheRef.current.set(dayCacheKey, freshSlots);
        setSlots(freshSlots);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!cachedDaySlots) {
          setSlots([]);
          setDayError(
            err instanceof Error ? err.message : "Unable to load available appointment times."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSlots(false);
      });

    return () => {
      controller.abort();
    };
  }, [stage, selectedDate, selectedServiceIds, preferredStaffId, dayReloadToken]);

  // Refresh availability on window focus and live SSE events (invalidates client caches immediately)
  useEffect(() => {
    const refreshAvailability = () => {
      if (stage !== 3 || selectedServiceIds.length === 0) return;
      monthCacheRef.current.clear();
      daySlotsCacheRef.current.clear();

      const svcKey = selectedServiceIds.join(",");
      const staffKey = preferredStaffId ?? "any";
      const monthParams = new URLSearchParams({
        mode: "month",
        year: String(calendarMonth.year),
        month: String(calendarMonth.month),
        serviceIds: svcKey,
      });
      if (preferredStaffId) monthParams.set("staffId", preferredStaffId);
      fetch(`/api/booking/availability?${monthParams.toString()}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.days)) {
            monthCacheRef.current.set(
              `${calendarMonth.year}-${calendarMonth.month}-${svcKey}-${staffKey}`,
              data.days
            );
            setMonthDays(data.days);
          }
        })
        .catch(() => {});

      if (selectedDate) {
        const dayParams = new URLSearchParams({
          mode: "day",
          date: selectedDate,
          serviceIds: selectedServiceIds.join(","),
        });
        if (preferredStaffId) dayParams.set("staffId", preferredStaffId);
        fetch(`/api/booking/availability?${dayParams.toString()}`)
          .then((res) => res.json())
          .then((data) => {
            if (Array.isArray(data.slots)) setSlots(data.slots);
          })
          .catch(() => {});
      }
    };

    window.addEventListener("focus", refreshAvailability);

    let es: EventSource | null = null;
    if (stage === 3 && typeof EventSource !== "undefined") {
      es = new EventSource("/api/booking/events");
      es.addEventListener("availability", refreshAvailability);
    }

    return () => {
      window.removeEventListener("focus", refreshAvailability);
      if (es) es.close();
    };
  }, [stage, calendarMonth, selectedDate, selectedServiceIds, preferredStaffId]);

  function toggleService(id: string) {
    setErrorMessage(null);
    setSelectedSlot(null);
    const maxServices = catalog?.settings?.maxServicesPerBooking ?? 5;
    setSelectedServiceIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= maxServices) {
        setErrorMessage(`You can select up to ${maxServices} services per appointment.`);
        return prev;
      }
      return [...prev, id];
    });
  }

  async function proceedToDetailsWithHold() {
    if (!selectedDate || !selectedSlot) return;
    setCreatingHold(true);
    setErrorMessage(null);
    try {
      if (holdToken) {
        await fetch(`/api/booking/holds?holdToken=${encodeURIComponent(holdToken)}`, {
          method: "DELETE",
        }).catch(() => {});
      }

      const res = await fetch("/api/booking/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateStr: selectedDate,
          startMinutes: selectedSlot.startMinutes,
          serviceIds: selectedServiceIds,
          preferredStaffId,
          sessionKey: getOrCreateSessionKey(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "This time slot is no longer available.");
        return;
      }

      setHoldToken(data.holdToken);
      setHoldExpiresAt(new Date(data.expiresAt).getTime());
      setIdempotencyKey(
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
      advanceToStage(4);
    } catch {
      setErrorMessage("Could not reserve this time slot. Please try again.");
    } finally {
      setCreatingHold(false);
    }
  }

  async function submitWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    try {
      const res = await fetch("/api/booking/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          preferredStaffId,
          preferredDate: selectedDate || todayNy,
          timePreference: waitlistTimePref,
          fullName,
          phone,
          email,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Could not join the waitlist.");
        return;
      }
      setWaitlistSubmitted(true);
    } catch {
      setErrorMessage("Unable to submit waitlist request.");
    }
  }

  async function handleConfirmAppointment() {
    if (!holdToken || !policyAccepted) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/booking/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdToken,
          idempotencyKey,
          fullName,
          phone,
          email,
          notes: notes || undefined,
          policyAccepted: true,
          website: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Unable to confirm your appointment.");
        return;
      }

      router.push(`/book/confirmation?token=${encodeURIComponent(data.managementToken)}`);
    } catch {
      setErrorMessage("A network error occurred. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const visibleSlots = useMemo(() => {
    if (periodFilter === "all") return slots;
    return slots.filter((s) => s.period === periodFilter);
  }, [slots, periodFilter]);

  if (loadingCatalog) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-10 text-center space-y-3">
        <p className="font-serif text-2xl text-[#49260F]">Preparing Your Booking Experience...</p>
        <p className="text-sm text-[#75675E]">Loading verified services and real-time availability.</p>
      </div>
    );
  }

  if (!catalog?.dbReady) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 md:p-8 space-y-3">
        <div className="flex items-start gap-3 text-[#7A271D]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-serif text-2xl text-[#49260F]">Booking System Connection Required</h2>
            <p className="text-sm text-[#75675E]">
              The appointment database could not be reached. Please try again in a moment or contact{" "}
              <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline text-[#49260F]">
                {BUSINESS_CONFIG.contact.primaryPhone}
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(calendarMonth.year, calendarMonth.month - 1, 15)));

  const firstWeekday = new Date(Date.UTC(calendarMonth.year, calendarMonth.month - 1, 1)).getUTCDay();

  return (
    <div ref={bookingTopRef} className="space-y-8">
      {!catalog.publicBookingEnabled && (
        <div className="bg-[#F9F6F0] border border-[#C9974D] px-5 py-3.5 text-xs text-[#49260F] flex flex-wrap items-center justify-between gap-2">
          <span>
            Online booking is in administrator setup mode until staff schedules and capacity are activated in{" "}
            <strong>Triza’s Studio Manager</strong>.
          </span>
          <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline font-medium">
            {BUSINESS_CONFIG.contact.primaryPhone}
          </a>
        </div>
      )}
      {/* Progress Indicator */}
      <nav aria-label="Booking steps" className="bg-white border border-[#DFD5CA] px-4 py-4 md:px-8">
        <ol className="grid grid-cols-5 gap-2">
          {STAGES.map((item) => {
            const isActive = stage === item.num;
            const isComplete = stage > item.num;
            return (
              <li key={item.num} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isComplete}
                  onClick={() => isComplete && setStage(item.num)}
                  className={`flex items-center gap-2 text-left transition-colors ${
                    isComplete ? "cursor-pointer" : "cursor-default"
                  }`}
                >
                  <span
                    className={`w-7 h-7 flex items-center justify-center text-xs font-medium border transition-colors ${
                      isActive
                        ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                        : isComplete
                          ? "bg-[#C9974D] text-[#49260F] border-[#C9974D]"
                          : "bg-[#F9F6F0] text-[#75675E] border-[#DFD5CA]"
                    }`}
                  >
                    {isComplete ? <Check className="h-3.5 w-3.5" /> : item.num}
                  </span>
                  <span
                    className={`hidden sm:inline text-xs uppercase tracking-[0.14em] ${
                      isActive ? "text-[#49260F] font-semibold" : "text-[#75675E]"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 bg-[#FFF8F6] border border-[#9E3F32] px-5 py-4 text-sm text-[#7A271D]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Workflow */}
        <div ref={stagePanelRef} className="lg:col-span-8 bg-white border border-[#DFD5CA] p-6 md:p-8 space-y-6">
          {/* STAGE 1 */}
          {stage === 1 && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="editorial-eyebrow text-[#C9974D]">Step 01</p>
                  <h2 className="font-serif text-3xl text-[#49260F]">Choose Your Service</h2>
                </div>
                <div className="relative w-full md:w-64">
                  <Search className="h-4 w-4 text-[#75675E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search treatments..."
                    className="w-full pl-9 pr-3 py-2 border border-[#DFD5CA] bg-[#F9F6F0] text-sm text-[#49260F] focus:outline-none focus:border-[#49260F]"
                  />
                </div>
              </div>

              {/* Horizontally scrollable category pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => setActiveCategoryId("all")}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.14em] whitespace-nowrap border transition-colors ${
                    activeCategoryId === "all"
                      ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                      : "bg-[#F9F6F0] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                  }`}
                >
                  All Services
                </button>
                {catalog.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`px-4 py-2 text-xs uppercase tracking-[0.14em] whitespace-nowrap border transition-colors ${
                      activeCategoryId === cat.id
                        ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                        : "bg-[#F9F6F0] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Services List */}
              {filteredServices.length === 0 ? (
                <p className="text-sm text-[#75675E] py-6">
                  No online-bookable services match your current filter. Call {BUSINESS_CONFIG.contact.primaryPhone} for custom inquiries.
                </p>
              ) : (
                <div className="divide-y divide-[#DFD5CA] border-t border-b border-[#DFD5CA]">
                  {filteredServices.map((svc) => {
                    const isSelected = selectedServiceIds.includes(svc.id);
                    const isBookableOnline =
                      svc.onlineBookingEnabled &&
                      svc.priceCents !== null &&
                      svc.durationMinutes !== null &&
                      svc.staffLinks.length > 0;
                    return (
                      <div
                        key={svc.id}
                        className={`py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                          isSelected ? "bg-[#F9F6F0]/80 px-3 -mx-3" : ""
                        }`}
                      >
                        <div className="flex items-start gap-4 max-w-xl">
                          {svc.imageUrl && (
                            <Image
                              src={svc.imageUrl}
                              alt={svc.name}
                              width={80}
                              height={80}
                              sizes="80px"
                              className="w-16 h-16 sm:w-20 sm:h-20 object-cover border border-[#DFD5CA] shrink-0"
                            />
                          )}
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h3 className="font-serif text-xl text-[#49260F]">{svc.name}</h3>
                              {!isBookableOnline && (
                                <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#E7D8CB] text-[#49260F]">
                                  Consultation
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-[#75675E] leading-relaxed">{svc.description}</p>
                            <div className="flex items-center gap-4 text-xs text-[#49260F]/80 pt-1">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-[#C9974D]" />
                                {svc.durationMinutes ? `${svc.durationMinutes} min` : "By Consultation"}
                              </span>
                              <span className="font-semibold">
                                {formatPrice(svc.priceCents, svc.priceType)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isBookableOnline ? (
                          <button
                            type="button"
                            onClick={() => toggleService(svc.id)}
                            className={`px-5 py-2.5 text-xs uppercase tracking-[0.16em] border transition-colors shrink-0 cursor-pointer ${
                              isSelected
                                ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                                : "bg-white text-[#49260F] border-[#49260F] hover:bg-[#49260F] hover:text-[#F9F6F0]"
                            }`}
                          >
                            {isSelected ? "Selected ✓" : "Select"}
                          </button>
                        ) : (
                          <a
                            href={BUSINESS_CONFIG.contact.primaryPhoneHref}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-[0.14em] border border-[#DFD5CA] text-[#49260F] hover:border-[#49260F] transition-colors shrink-0"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#C9974D]" />
                            Call to Schedule
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={selectedServiceIds.length === 0}
                  onClick={() => {
                    setErrorMessage(null);
                    advanceToStage(2);
                  }}
                  className="px-7 py-3.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em] disabled:opacity-40 hover:bg-[#3A1E0C] transition-colors"
                >
                  Continue to Specialist
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2 */}
          {stage === 2 && (
            <div className="space-y-6">
              <div>
                <p className="editorial-eyebrow text-[#C9974D]">Step 02</p>
                <h2 className="font-serif text-3xl text-[#49260F]">Choose Your Specialist</h2>
                <p className="text-sm text-[#75675E] mt-1">
                  Select a specialist or let us pair you with the first available qualified stylist.
                </p>
              </div>

              {eligibleStaff.length === 0 ? (
                <div className="p-6 bg-[#F9F6F0] border border-[#DFD5CA] space-y-2">
                  <p className="font-serif text-xl text-[#49260F]">Specialist Assignment Required</p>
                  <p className="text-sm text-[#75675E]">
                    Online specialist schedules are currently unconfigured for this combination. Please call{" "}
                    <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline text-[#49260F]">
                      {BUSINESS_CONFIG.contact.primaryPhone}
                    </a>
                    .
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setPreferredStaffId(null)}
                    className={`p-5 text-left border transition-colors ${
                      preferredStaffId === null
                        ? "border-[#49260F] bg-[#F9F6F0]"
                        : "border-[#DFD5CA] hover:border-[#49260F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Sparkles className="h-5 w-5 text-[#C9974D]" />
                      {preferredStaffId === null && <Check className="h-4 w-4 text-[#49260F]" />}
                    </div>
                    <p className="font-serif text-xl text-[#49260F] mt-3">Any Available Specialist</p>
                    <p className="text-xs text-[#75675E] mt-1">
                      Maximizes available appointment times across our qualified team.
                    </p>
                  </button>

                  {eligibleStaff.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setPreferredStaffId(member.id)}
                      className={`p-5 text-left border transition-colors ${
                        preferredStaffId === member.id
                          ? "border-[#49260F] bg-[#F9F6F0]"
                          : "border-[#DFD5CA] hover:border-[#49260F]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <User className="h-5 w-5 text-[#49260F]" />
                        {preferredStaffId === member.id && <Check className="h-4 w-4 text-[#49260F]" />}
                      </div>
                      <p className="font-serif text-xl text-[#49260F] mt-3">{member.name}</p>
                      <p className="text-xs text-[#75675E] mt-1">{member.title ?? "Salon Specialist"}</p>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage(1)}
                  className="px-5 py-3 border border-[#DFD5CA] text-xs uppercase tracking-[0.16em] text-[#49260F] hover:border-[#49260F]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={eligibleStaff.length === 0}
                  onClick={() => {
                    setSelectedDate("");
                    advanceToStage(3);
                  }}
                  className="px-7 py-3.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em] disabled:opacity-40 hover:bg-[#3A1E0C]"
                >
                  Continue to Date & Time
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3 */}
          {stage === 3 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <p className="editorial-eyebrow text-[#C9974D]">Step 03</p>
                <h2 className="font-serif text-3xl text-[#49260F]">Choose Your Date & Time</h2>
                <p className="text-xs text-[#75675E]">
                  All appointment times are shown in Jersey City local time (Eastern Time).
                </p>
              </div>

              {/* Month Navigation */}
              <div className="border border-[#DFD5CA] p-4 md:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() =>
                      setCalendarMonth((prev) =>
                        prev.month === 1 ? { year: prev.year - 1, month: 12 } : { year: prev.year, month: prev.month - 1 }
                      )
                    }
                    className="p-2 border border-[#DFD5CA] text-[#49260F] hover:border-[#49260F]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <p className="font-serif text-xl text-[#49260F]">{monthLabel}</p>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() =>
                      setCalendarMonth((prev) =>
                        prev.month === 12 ? { year: prev.year + 1, month: 1 } : { year: prev.year, month: prev.month + 1 }
                      )
                    }
                    className="p-2 border border-[#DFD5CA] text-[#49260F] hover:border-[#49260F]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#75675E]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Limited
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Full
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-stone-300" /> Closed / Past
                  </span>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-[0.14em] text-[#75675E]">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                {loadingMonth ? (
                  <div className="grid grid-cols-7 gap-1.5" aria-busy="true" aria-label="Loading calendar">
                    {Array.from({ length: 35 }).map((_, idx) => (
                      <div key={idx} className="h-12 bg-[#F9F6F0] border border-[#EAE3DA] animate-pulse" />
                    ))}
                  </div>
                ) : monthError && monthDays.length === 0 ? (
                  <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-[#49260F]">{monthError}</p>
                    <button
                      type="button"
                      onClick={() => setMonthReloadToken((v) => v + 1)}
                      className="px-4 py-2 text-xs uppercase tracking-[0.16em] bg-[#49260F] text-[#F9F6F0] hover:bg-[#5E3418]"
                    >
                      Retry Calendar
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: firstWeekday }).map((_, idx) => (
                      <div key={`empty-${idx}`} />
                    ))}
                    {monthDays.map((day) => {
                      const dayNum = Number(day.date.split("-")[2]);
                      const isSelected = selectedDate === day.date;
                      const isToday = day.date === todayNy;
                      const isDisabled = day.status === "gray" || day.status === "red";

                      const dotColor =
                        day.status === "green"
                          ? "bg-emerald-600"
                          : day.status === "amber"
                            ? "bg-amber-500"
                            : day.status === "red"
                              ? "bg-rose-500"
                              : "bg-stone-300";

                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={isDisabled}
                          aria-label={`${day.date} - ${day.slotsCount} available slots`}
                          onClick={() => setSelectedDate(day.date)}
                          className={`relative h-12 flex flex-col items-center justify-center border text-sm transition-colors ${
                            isSelected
                              ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                              : isDisabled
                                ? "bg-[#F9F6F0] text-[#B5AAA0] border-[#EAE3DA] cursor-not-allowed"
                                : "bg-white text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                          } ${isToday && !isSelected ? "ring-1 ring-[#C9974D]" : ""}`}
                        >
                          <span>{dayNum}</span>
                          <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${dotColor}`} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Time Slots */}
              {selectedDate && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-serif text-xl text-[#49260F] flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-[#C9974D]" />
                      Available Times for {selectedDate}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {(["all", "morning", "afternoon", "evening"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPeriodFilter(p)}
                          className={`px-3 py-1 text-[11px] uppercase tracking-[0.12em] border ${
                            periodFilter === p
                              ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                              : "bg-[#F9F6F0] text-[#49260F] border-[#DFD5CA]"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {loadingSlots ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5" aria-busy="true">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className="h-14 bg-[#F9F6F0] border border-[#EAE3DA] animate-pulse" />
                      ))}
                    </div>
                  ) : dayError && visibleSlots.length === 0 ? (
                    <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-[#49260F]">{dayError}</p>
                      <button
                        type="button"
                        onClick={() => setDayReloadToken((v) => v + 1)}
                        className="px-4 py-2 text-xs uppercase tracking-[0.16em] bg-[#49260F] text-[#F9F6F0] hover:bg-[#5E3418]"
                      >
                        Retry Times
                      </button>
                    </div>
                  ) : visibleSlots.length === 0 ? (
                    <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] space-y-3">
                      <p className="text-sm text-[#49260F]">
                        No open appointment times remain for this selection.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowWaitlist((v) => !v)}
                        className="text-xs uppercase tracking-[0.16em] text-[#49260F] underline"
                      >
                        Join the Waitlist for {selectedDate}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {visibleSlots.map((slot) => {
                        const isPicked = selectedSlot?.startMinutes === slot.startMinutes;
                        return (
                          <button
                            key={slot.startMinutes}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`py-3 px-3 border text-center transition-colors ${
                              isPicked
                                ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                                : "bg-white text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                            }`}
                          >
                            <span className="block text-sm font-medium">{slot.startTimeLabel}</span>
                            <span
                              className={`block text-[10px] mt-0.5 ${
                                isPicked ? "text-[#E7D8CB]" : "text-[#75675E]"
                              }`}
                            >
                              Ends {slot.endTimeLabel}
                            </span>
                            {slot.remainingCapacity !== undefined && slot.remainingCapacity <= 2 && (
                              <span
                                className={`block text-[9px] uppercase tracking-[0.12em] mt-1 ${
                                  isPicked ? "text-[#C9974D]" : "text-amber-700"
                                }`}
                              >
                                {slot.remainingCapacity === 1
                                  ? "Last Spot"
                                  : `Only ${slot.remainingCapacity} Left`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showWaitlist && (
                    <form onSubmit={submitWaitlist} className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] space-y-4">
                      <p className="font-serif text-xl text-[#49260F]">Request Waitlist Notification</p>
                      {waitlistSubmitted ? (
                        <p className="text-sm text-emerald-800">
                          You have been added to our waitlist. Our team will contact you directly if an opening appears.
                        </p>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              required
                              placeholder="Full Name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              className="px-3 py-2 border border-[#DFD5CA] bg-white text-sm"
                            />
                            <input
                              required
                              placeholder="Phone Number"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="px-3 py-2 border border-[#DFD5CA] bg-white text-sm"
                            />
                            <input
                              required
                              type="email"
                              placeholder="Email Address"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="px-3 py-2 border border-[#DFD5CA] bg-white text-sm"
                            />
                            <select
                              value={waitlistTimePref}
                              onChange={(e) => setWaitlistTimePref(e.target.value)}
                              className="px-3 py-2 border border-[#DFD5CA] bg-white text-sm"
                            >
                              <option value="Any">Any Time</option>
                              <option value="Morning">Morning (10 AM – 12 PM)</option>
                              <option value="Afternoon">Afternoon (12 PM – 5 PM)</option>
                              <option value="Evening">Evening (5 PM – Close)</option>
                            </select>
                          </div>
                          <button
                            type="submit"
                            className="px-5 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.16em]"
                          >
                            Join Waitlist
                          </button>
                        </>
                      )}
                    </form>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage(2)}
                  className="px-5 py-3 border border-[#DFD5CA] text-xs uppercase tracking-[0.16em] text-[#49260F] hover:border-[#49260F]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!selectedSlot || creatingHold}
                  onClick={proceedToDetailsWithHold}
                  className="px-7 py-3.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em] disabled:opacity-40 hover:bg-[#3A1E0C]"
                >
                  {creatingHold ? "Reserving Time..." : "Continue to Your Details"}
                </button>
              </div>
            </div>
          )}

          {/* STAGE 4 */}
          {stage === 4 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="editorial-eyebrow text-[#C9974D]">Step 04</p>
                  <h2 className="font-serif text-3xl text-[#49260F]">Enter Your Details</h2>
                </div>
                {holdSecondsLeft > 0 && (
                  <span className="px-3 py-1.5 bg-[#F9F6F0] border border-[#C9974D] text-xs text-[#49260F] tabular-nums">
                    Time held for {Math.floor(holdSecondsLeft / 60)}:
                    {String(holdSecondsLeft % 60).padStart(2, "0")}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] md:col-span-2">
                  <span>Full Name *</span>
                  <input
                    ref={fullNameRef}
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
                  />
                </label>

                <label className="space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F]">
                  <span>Phone Number *</span>
                  <input
                    ref={phoneRef}
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(551) 000-0000"
                    className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
                  />
                </label>

                <label className="space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F]">
                  <span>Email Address *</span>
                  <input
                    ref={emailRef}
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
                  />
                </label>

                <label className="space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] md:col-span-2">
                  <span>Appointment Notes (Optional)</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Hair length, sensitivity preferences, or special requests..."
                    className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
                  />
                </label>

                {/* Honeypot */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />
              </div>

              <label className="flex items-start gap-3 p-4 bg-[#F9F6F0] border border-[#DFD5CA] text-xs text-[#49260F] cursor-pointer">
                <input
                  ref={policyRef}
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => setPolicyAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#49260F]"
                />
                <span className="leading-relaxed">
                  I acknowledge the salon booking policy:{" "}
                  {catalog.settings?.cancellationPolicyText ??
                    "Please notify us at least 24 hours in advance if you need to cancel or reschedule."}{" "}
                  Payment is collected in person at the salon.
                </span>
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (holdToken) {
                      await fetch(`/api/booking/holds?holdToken=${encodeURIComponent(holdToken)}`, {
                        method: "DELETE",
                      }).catch(() => {});
                      setHoldToken(null);
                      setHoldExpiresAt(null);
                    }
                    setStage(3);
                  }}
                  className="px-5 py-3 border border-[#DFD5CA] text-xs uppercase tracking-[0.16em] text-[#49260F] hover:border-[#49260F]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!fullName.trim()) {
                      setErrorMessage("Please enter your full name to continue.");
                      focusInvalidField(fullNameRef.current);
                      return;
                    }
                    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
                      setErrorMessage("Please enter a valid mobile or phone number.");
                      focusInvalidField(phoneRef.current);
                      return;
                    }
                    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                      setErrorMessage("Please enter a valid email address.");
                      focusInvalidField(emailRef.current);
                      return;
                    }
                    if (!policyAccepted) {
                      setErrorMessage("Please acknowledge the salon booking policy before continuing.");
                      focusInvalidField(policyRef.current);
                      return;
                    }
                    setErrorMessage(null);
                    advanceToStage(5);
                  }}
                  className="px-7 py-3.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em] hover:bg-[#3A1E0C]"
                >
                  Review & Confirm
                </button>
              </div>
            </div>
          )}

          {/* STAGE 5 */}
          {stage === 5 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="editorial-eyebrow text-[#C9974D]">Step 05</p>
                  <h2 className="font-serif text-3xl text-[#49260F]">Review & Confirm</h2>
                </div>
                {holdSecondsLeft > 0 && (
                  <span className="px-3 py-1.5 bg-[#F9F6F0] border border-[#C9974D] text-xs text-[#49260F] tabular-nums">
                    Time held for {Math.floor(holdSecondsLeft / 60)}:
                    {String(holdSecondsLeft % 60).padStart(2, "0")}
                  </span>
                )}
              </div>

              <div className="bg-[#F9F6F0] border border-[#DFD5CA] p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Date & Time (ET)</p>
                    <p className="font-medium text-[#49260F] mt-1">
                      {selectedDate} · {selectedSlot?.startTimeLabel} – {selectedSlot?.endTimeLabel}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Specialist</p>
                    <p className="font-medium text-[#49260F] mt-1">
                      {preferredStaffId
                        ? catalog.staff.find((s) => s.id === preferredStaffId)?.name ?? "Assigned Specialist"
                        : "Any Available Specialist"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Guest</p>
                    <p className="font-medium text-[#49260F] mt-1">{fullName}</p>
                    <p className="text-xs text-[#75675E]">{phone} · {email}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Location</p>
                    <p className="font-medium text-[#49260F] mt-1">{BUSINESS_CONFIG.primaryLocation.street}, {BUSINESS_CONFIG.primaryLocation.suite}</p>
                    <p className="text-xs text-[#75675E]">{BUSINESS_CONFIG.primaryLocation.entranceInstructions}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#DFD5CA] flex items-center justify-between">
                  <span className="text-[#75675E]">Payment Method</span>
                  <span className="font-medium text-[#49260F]">Pay at Salon</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage(4)}
                  className="px-5 py-3 border border-[#DFD5CA] text-xs uppercase tracking-[0.16em] text-[#49260F] hover:border-[#49260F]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmAppointment}
                  className="px-8 py-4 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.2em] font-medium disabled:opacity-50 hover:bg-[#3A1E0C]"
                >
                  {submitting ? "Confirming..." : "Confirm Appointment"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Persistent Appointment Summary (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 bg-white border border-[#DFD5CA] p-6 sticky top-28 space-y-5">
          <div className="border-b border-[#DFD5CA] pb-4">
            <p className="editorial-eyebrow text-[#C9974D]">Appointment Summary</p>
            <h3 className="font-serif text-2xl text-[#49260F] mt-1">Your Visit</h3>
          </div>

          {selectedServices.length === 0 ? (
            <p className="text-sm text-[#75675E]">Select one or more services to begin.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {selectedServices.map((svc) => (
                <li key={svc.id} className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[#49260F] font-medium">{svc.name}</p>
                    <p className="text-xs text-[#75675E]">{svc.durationMinutes} min</p>
                  </div>
                  <span className="text-[#49260F] font-medium">
                    {formatPrice(svc.priceCents, svc.priceType)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {selectedDate && selectedSlot && (
            <div className="pt-4 border-t border-[#DFD5CA] text-sm space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-[#75675E]">Scheduled Time (ET)</p>
              <p className="text-[#49260F] font-medium">{selectedDate}</p>
              <p className="text-[#75675E]">
                {selectedSlot.startTimeLabel} – {selectedSlot.endTimeLabel}
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-[#DFD5CA] space-y-2 text-sm">
            <div className="flex justify-between text-[#75675E]">
              <span>Estimated Duration</span>
              <span>{totalDurationMinutes} min</span>
            </div>
            <div className="flex justify-between font-serif text-xl text-[#49260F]">
              <span>Estimated Total</span>
              <span>${(totalPriceCents / 100).toFixed(2).replace(/\.00$/, "")}</span>
            </div>
            <p className="text-[11px] text-[#75675E]">Pay at Salon · No online prepayment required.</p>
          </div>
        </aside>
      </div>

      {/* Mobile Collapsible Summary */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#DFD5CA] px-4 py-3 shadow-lg">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">
              {selectedServices.length} Service{selectedServices.length === 1 ? "" : "s"} · {totalDurationMinutes} min
            </p>
            <p className="font-serif text-lg text-[#49260F]">
              Estimated ${(totalPriceCents / 100).toFixed(2).replace(/\.00$/, "")}
            </p>
          </div>
          <span className="text-xs uppercase tracking-[0.14em] text-[#49260F] underline">
            {mobileSummaryOpen ? "Hide" : "Summary"}
          </span>
        </button>
        {mobileSummaryOpen && selectedServices.length > 0 && (
          <ul className="mt-3 pt-3 border-t border-[#DFD5CA] space-y-1.5 text-xs text-[#49260F]">
            {selectedServices.map((s) => (
              <li key={s.id} className="flex justify-between">
                <span>{s.name}</span>
                <span>{formatPrice(s.priceCents, s.priceType)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
