"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Calendar, Phone, RefreshCw, XCircle } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";

interface ManagedAppointment {
  publicRef: string;
  status: string;
  dateLabel: string;
  startTimeLabel: string;
  endTimeLabel: string;
  totalDurationMinutes: number;
  totalPriceCents: number;
  customer: {
    fullName: string;
    phone: string;
    email: string;
  };
  items: {
    id: string;
    serviceId: string;
    serviceName: string;
    durationMinutes: number;
    priceCents: number;
    staffName: string;
  }[];
}

interface TimeSlot {
  startMinutes: number;
  endMinutes: number;
  startTimeLabel: string;
  endTimeLabel: string;
}

function ManageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [appt, setAppt] = useState<ManagedAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedStartMinutes, setSelectedStartMinutes] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAppointment = useCallback(async () => {
    if (!token) {
      setError("A secure appointment management link is required.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/booking/manage?token=${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Unable to load appointment.");
      setAppt(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load appointment.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAppointment();
  }, [loadAppointment]);

  useEffect(() => {
    if (!rescheduleOpen || !newDate || !appt) return;
    const serviceIds = appt.items.map((i) => i.serviceId).join(",");
    fetch(`/api/booking/availability?mode=day&date=${encodeURIComponent(newDate)}&serviceIds=${encodeURIComponent(serviceIds)}`)
      .then((res) => res.json())
      .then((data) => {
        setSlots(Array.isArray(data.slots) ? data.slots : []);
        setSelectedStartMinutes(null);
      })
      .catch(() => setSlots([]));
  }, [rescheduleOpen, newDate, appt]);

  async function handleCancel() {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/booking/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "cancel", reason: "Cancelled by customer online" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Unable to cancel appointment.");
      setNotice("Your appointment has been cancelled.");
      await loadAppointment();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancellation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReschedule() {
    if (!newDate || selectedStartMinutes === null) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/booking/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "reschedule",
          newDateStr: newDate,
          newStartMinutes: selectedStartMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Unable to reschedule appointment.");
      setNotice("Your appointment has been rescheduled.");
      setRescheduleOpen(false);
      await loadAppointment();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rescheduling failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-12 text-center">
        <p className="font-serif text-2xl text-[#49260F]">Loading Your Appointment...</p>
      </div>
    );
  }

  if (error && !appt) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-10 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#49260F]">Manage Appointment</h1>
        <p className="text-sm text-[#75675E]">{error}</p>
        <p className="text-xs text-[#75675E]">
          Need assistance? Call us at{" "}
          <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline text-[#49260F]">
            {BUSINESS_CONFIG.contact.primaryPhone}
          </a>
          .
        </p>
      </div>
    );
  }

  if (!appt) return null;

  const isTerminal = appt.status === "CANCELLED" || appt.status === "COMPLETED" || appt.status === "NO_SHOW";

  return (
    <div className="bg-white border border-[#DFD5CA] p-8 md:p-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFD5CA] pb-6">
        <div>
          <p className="editorial-eyebrow text-[#C9974D]">Reference · {appt.publicRef}</p>
          <h1 className="font-serif text-3xl md:text-4xl text-[#49260F] mt-1">
            Manage Your Appointment
          </h1>
        </div>
        <span className="px-3.5 py-1.5 bg-[#F9F6F0] border border-[#DFD5CA] text-xs uppercase tracking-[0.16em] text-[#49260F]">
          {appt.status.replace("_", " ")}
        </span>
      </div>

      {notice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-4 bg-[#FFF8F6] border border-[#9E3F32] text-sm text-[#7A271D]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
        <div className="p-4 bg-[#F9F6F0] border border-[#DFD5CA] space-y-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">Scheduled Time (ET)</p>
          <p className="font-serif text-xl text-[#49260F]">{appt.dateLabel}</p>
          <p className="text-[#49260F]">
            {appt.startTimeLabel} – {appt.endTimeLabel} ({appt.totalDurationMinutes} min)
          </p>
        </div>
        <div className="p-4 bg-[#F9F6F0] border border-[#DFD5CA] space-y-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">Guest Details</p>
          <p className="font-serif text-xl text-[#49260F]">{appt.customer.fullName}</p>
          <p className="text-[#75675E]">
            {appt.customer.phone} · {appt.customer.email}
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#DFD5CA] border-t border-b border-[#DFD5CA]">
        {appt.items.map((item) => (
          <div key={item.id} className="py-3 flex justify-between text-sm">
            <div>
              <p className="font-medium text-[#49260F]">{item.serviceName}</p>
              <p className="text-xs text-[#75675E]">
                {item.staffName} · {item.durationMinutes} min
              </p>
            </div>
            <span className="font-medium text-[#49260F]">
              ${(item.priceCents / 100).toFixed(2).replace(/\.00$/, "")}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <a
          href={`/api/booking/ics?token=${encodeURIComponent(token)}`}
          className="inline-flex items-center gap-2 px-5 py-3 border border-[#49260F] text-[#49260F] text-xs uppercase tracking-[0.16em]"
        >
          <Calendar className="h-4 w-4" />
          Add to Calendar
        </a>

        {!isTerminal && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => setRescheduleOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.16em]"
            >
              <RefreshCw className="h-4 w-4" />
              Reschedule
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="inline-flex items-center gap-2 px-5 py-3 border border-[#9E3F32] text-[#9E3F32] text-xs uppercase tracking-[0.16em]"
            >
              <XCircle className="h-4 w-4" />
              Cancel Appointment
            </button>
          </>
        )}

        <a
          href={BUSINESS_CONFIG.contact.primaryPhoneHref}
          className="inline-flex items-center gap-2 px-5 py-3 border border-[#DFD5CA] text-[#49260F] text-xs uppercase tracking-[0.16em]"
        >
          <Phone className="h-4 w-4" />
          Contact Salon
        </a>
      </div>

      {rescheduleOpen && !isTerminal && (
        <div className="p-6 bg-[#F9F6F0] border border-[#DFD5CA] space-y-4">
          <p className="font-serif text-2xl text-[#49260F]">Select a New Date & Time</p>
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="px-4 py-2.5 border border-[#DFD5CA] bg-white text-sm text-[#49260F]"
          />
          {newDate && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slots.length === 0 ? (
                <p className="text-sm text-[#75675E] col-span-full">No open slots on {newDate}.</p>
              ) : (
                slots.map((slot) => (
                  <button
                    key={slot.startMinutes}
                    type="button"
                    onClick={() => setSelectedStartMinutes(slot.startMinutes)}
                    className={`py-2.5 px-3 border text-xs ${
                      selectedStartMinutes === slot.startMinutes
                        ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                        : "bg-white text-[#49260F] border-[#DFD5CA]"
                    }`}
                  >
                    {slot.startTimeLabel}
                  </button>
                ))
              )}
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || selectedStartMinutes === null}
              onClick={handleReschedule}
              className="px-6 py-3 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.16em] disabled:opacity-40"
            >
              Confirm New Time
            </button>
          </div>
        </div>
      )}

      <div className="pt-2">
        <Link href="/" className="text-xs uppercase tracking-[0.16em] text-[#75675E] underline">
          Return to Website
        </Link>
      </div>
    </div>
  );
}

export default function ManageAppointmentPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0] min-h-[70vh]">
      <div className="editorial-container max-w-4xl">
        <Suspense fallback={<div className="p-10 text-center">Loading appointment...</div>}>
          <ManageContent />
        </Suspense>
      </div>
    </section>
  );
}
