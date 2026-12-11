"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Calendar, CheckCircle2, MapPin, Phone, Printer, Settings2 } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";

interface AppointmentSummary {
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
  location: {
    name: string;
    street: string;
    suite: string;
    city: string;
    state: string;
    zip: string;
    primaryPhone: string;
    googleMapsUrl?: string | null;
  };
  items: {
    id: string;
    serviceName: string;
    durationMinutes: number;
    priceCents: number;
    staffName: string;
  }[];
}

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [data, setData] = useState<AppointmentSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setError("Missing confirmation token.");
      setLoading(false);
      return;
    }
    fetch(`/api/booking/manage?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Unable to load confirmation.");
        setData(json);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load confirmation."))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-12 text-center">
        <p className="font-serif text-2xl text-[#49260F]">Loading Your Confirmation...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-10 space-y-4 text-center">
        <h1 className="font-serif text-3xl text-[#49260F]">Confirmation Unavailable</h1>
        <p className="text-sm text-[#75675E]">{error ?? "We could not locate this appointment."}</p>
        <Link
          href="/book"
          className="inline-block px-6 py-3 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em]"
        >
          Return to Booking
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#DFD5CA] p-8 md:p-12 space-y-8 print:border-none print:p-0">
      <div className="text-center space-y-3 border-b border-[#DFD5CA] pb-8">
        <CheckCircle2 className="h-10 w-10 text-[#C9974D] mx-auto" />
        <p className="editorial-eyebrow text-[#C9974D]">Booking Reference · {data.publicRef}</p>
        <h1 className="font-serif text-4xl md:text-5xl text-[#49260F]">
          Your Beauty Appointment Is Confirmed.
        </h1>
        <p className="text-sm text-[#75675E]">
          We look forward to welcoming you, {data.customer.fullName}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] space-y-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Date & Time (Eastern Time)</p>
          <p className="font-serif text-2xl text-[#49260F]">{data.dateLabel}</p>
          <p className="text-[#49260F]">
            {data.startTimeLabel} – {data.endTimeLabel} ({data.totalDurationMinutes} min)
          </p>
        </div>

        <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] space-y-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Salon Location</p>
          <p className="font-serif text-2xl text-[#49260F]">{BUSINESS_CONFIG.name}</p>
          <p className="text-[#49260F]">
            {data.location.street}, {data.location.suite}, {data.location.city}, {data.location.state}{" "}
            {data.location.zip}
          </p>
          <p className="text-xs text-[#75675E]">
            {BUSINESS_CONFIG.primaryLocation.entranceInstructions} · {data.location.primaryPhone}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.16em] text-[#75675E]">Selected Services</p>
        <div className="divide-y divide-[#DFD5CA] border-t border-b border-[#DFD5CA]">
          {data.items.map((item) => (
            <div key={item.id} className="py-3.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-[#49260F]">{item.serviceName}</p>
                <p className="text-xs text-[#75675E]">
                  Specialist: {item.staffName} · {item.durationMinutes} min
                </p>
              </div>
              <span className="font-medium text-[#49260F]">
                ${(item.priceCents / 100).toFixed(2).replace(/\.00$/, "")}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center pt-2">
          <span className="text-sm text-[#75675E]">Estimated Total (Pay at Salon)</span>
          <span className="font-serif text-2xl text-[#49260F]">
            ${(data.totalPriceCents / 100).toFixed(2).replace(/\.00$/, "")}
          </span>
        </div>
      </div>

      <div className="p-5 bg-[#F9F6F0] border border-[#DFD5CA] text-xs text-[#75675E] space-y-1.5">
        <p className="uppercase tracking-[0.14em] text-[#49260F] font-medium">
          Preparation & Cancellation Policy
        </p>
        <p>
          Please arrive 5–10 minutes prior to your appointment to locate Third Floor, Suite 315/315B
          (entrance behind Grocery Square). Please notify us at least 24 hours in advance if you need
          to cancel or reschedule.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-3 border border-[#49260F] text-[#49260F] text-xs uppercase tracking-[0.16em] hover:bg-[#49260F] hover:text-[#F9F6F0] transition-colors"
        >
          <Printer className="h-4 w-4" />
          Download / Print Confirmation
        </button>

        <a
          href={`/api/booking/ics?token=${encodeURIComponent(token)}`}
          className="inline-flex items-center gap-2 px-5 py-3 border border-[#49260F] text-[#49260F] text-xs uppercase tracking-[0.16em] hover:bg-[#49260F] hover:text-[#F9F6F0] transition-colors"
        >
          <Calendar className="h-4 w-4" />
          Add to Calendar (.ics)
        </a>

        <Link
          href={`/book/manage?token=${encodeURIComponent(token)}`}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.16em] hover:bg-[#3A1E0C] transition-colors"
        >
          <Settings2 className="h-4 w-4" />
          Manage Appointment
        </Link>

        {data.location.googleMapsUrl && (
          <a
            href={data.location.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 border border-[#DFD5CA] text-[#49260F] text-xs uppercase tracking-[0.16em] hover:border-[#49260F]"
          >
            <MapPin className="h-4 w-4" />
            Get Directions
          </a>
        )}

        <a
          href={BUSINESS_CONFIG.contact.primaryPhoneHref}
          className="inline-flex items-center gap-2 px-5 py-3 border border-[#DFD5CA] text-[#49260F] text-xs uppercase tracking-[0.16em] hover:border-[#49260F]"
        >
          <Phone className="h-4 w-4" />
          Call Salon
        </a>

        <Link
          href="/"
          className="ml-auto text-xs uppercase tracking-[0.16em] text-[#75675E] underline hover:text-[#49260F]"
        >
          Return to Website
        </Link>
      </div>
    </div>
  );
}

export default function BookingConfirmationPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0] min-h-[70vh]">
      <div className="editorial-container max-w-4xl">
        <Suspense fallback={<div className="p-10 text-center">Loading confirmation...</div>}>
          <ConfirmationContent />
        </Suspense>
      </div>
    </section>
  );
}
