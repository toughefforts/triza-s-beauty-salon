"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowUpRight, Calendar, CheckCircle2, Clock, MapPin, Phone } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { SERVICE_CATEGORIES } from "@/content/services";
import { trackEvent } from "@/lib/analytics";

const bookingSchema = z.object({
  category: z.string().min(1, "Please select a service category."),
  treatment: z.string().optional(),
  preferredDate: z.string().min(1, "Please select a preferred date."),
  preferredTimeWindow: z.string().min(1, "Please select a preferred time window."),
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z.string().trim().min(7, "Please enter a valid phone number."),
  email: z.string().trim().email("Please enter a valid email address."),
  notes: z.string().max(1000).optional(),
  policyAccepted: z.boolean().refine((val) => val === true, {
    message: "Please acknowledge our booking and cancellation policy.",
  }),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

interface BookingClientProps {
  initialCategory?: string;
  initialTreatment?: string;
}

export function BookingClient({ initialCategory = "", initialTreatment = "" }: BookingClientProps) {
  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle"
  );
  const [serverMessage, setServerMessage] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      category: initialCategory || SERVICE_CATEGORIES[0].slug,
      treatment: initialTreatment,
      preferredDate: "",
      preferredTimeWindow: "Morning (10:00 AM – 1:00 PM)",
      name: "",
      phone: "",
      email: "",
      notes: "",
      policyAccepted: false,
    },
  });

  const selectedSlug = watch("category");
  const activeCategory =
    SERVICE_CATEGORIES.find((c) => c.slug === selectedSlug) ?? SERVICE_CATEGORIES[0];

  const onSubmit = async (values: BookingFormValues) => {
    setSubmitStatus("submitting");
    setServerMessage("");
    trackEvent("booking_started", { category: values.category });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "booking-request",
          name: values.name,
          email: values.email,
          phone: values.phone,
          category: activeCategory.title,
          treatment: values.treatment,
          preferredDate: values.preferredDate,
          preferredTimeWindow: values.preferredTimeWindow,
          message: values.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitStatus("error");
        setServerMessage(data.error || "Unable to send request. Please call the salon directly.");
        return;
      }
      setSubmitStatus("success");
      setServerMessage(data.message);
    } catch {
      setSubmitStatus("error");
      setServerMessage("Network error. Please call us directly to schedule your visit.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
      {/* Left: Official Square Booking & Direct Call Options */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-[#49260F] text-[#F9F6F0] p-8 space-y-5">
          <p className="editorial-eyebrow text-[#C9974D]">Option 01 · Online Booking Portal</p>
          <h2 className="font-serif text-3xl text-[#F9F6F0]">Book via Square</h2>
          <p className="text-sm text-[#F9F6F0]/80 leading-relaxed">
            Use Triza’s Beauty Salon’s Square site to view our online booking portal and schedule
            your visit in Eastern Time (America/New_York).
          </p>
          <a
            href={BUSINESS_CONFIG.booking.externalBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("book_appointment_click", { location: "square_portal" })}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#F9F6F0] text-[#49260F] hover:bg-[#FFFFFF] py-4 px-6 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
          >
            <span>Open Square Booking Site</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-4">
          <p className="editorial-eyebrow text-[#C9974D]">Option 02 · Direct Salon Desk</p>
          <h2 className="font-serif text-2xl text-[#49260F]">Prefer to Speak With Us?</h2>
          <p className="text-sm text-[#75675E] leading-relaxed">
            For same-day availability, Sunday hours, color consultations, or group occasion
            bookings, please call our Jersey City salon directly.
          </p>
          <a
            href={BUSINESS_CONFIG.contact.primaryPhoneHref}
            onClick={() => trackEvent("phone_click", { location: "booking_page" })}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#49260F] hover:text-[#C9974D]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>{BUSINESS_CONFIG.contact.primaryPhone}</span>
          </a>

          <div className="pt-4 border-t border-[#DFD5CA] space-y-2 text-xs text-[#75675E]">
            <p className="flex items-start gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{BUSINESS_CONFIG.primaryLocation.fullAddress}</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="h-3.5 w-3.5 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>All times are in Eastern Time (America/New_York).</span>
            </p>
          </div>
        </div>
      </div>

      {/* Right: Appointment Request Enquiry Fallback */}
      <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10">
        <div className="space-y-2 mb-8">
          <p className="editorial-eyebrow text-[#C9974D]">Option 03 · Appointment Request</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
            Request a Preferred Time
          </h2>
          <p className="text-sm text-[#75675E]">
            Submit your preferred service and time window below. Our team will reach out by phone
            or email to confirm your appointment.
          </p>
        </div>

        {submitStatus === "success" ? (
          <div className="bg-[#F9F6F0] border border-[#C9974D] p-8 space-y-4">
            <div className="flex items-center gap-2.5 text-[#49260F]">
              <CheckCircle2 className="h-5 w-5 text-[#C9974D]" aria-hidden="true" />
              <h3 className="font-serif text-2xl">Appointment Request Received</h3>
            </div>
            <p className="text-sm text-[#24201D] leading-relaxed">{serverMessage}</p>
            <p className="text-xs text-[#75675E]">
              Note: Submitting this request does not guarantee a time slot until confirmed by our
              Jersey City salon team.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="booking-category"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Service Category *
                </label>
                <select
                  id="booking-category"
                  {...register("category")}
                  className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                >
                  {SERVICE_CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.title}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="text-xs text-red-700 mt-1">{errors.category.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-treatment"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Specific Treatment (Optional)
                </label>
                <select
                  id="booking-treatment"
                  {...register("treatment")}
                  className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                >
                  <option value="">Any / Consultation</option>
                  {activeCategory.treatments.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Preferred Date *
                </label>
                <div className="relative">
                  <Calendar
                    className="h-4 w-4 text-[#75675E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-date"
                    type="date"
                    {...register("preferredDate")}
                    className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                  />
                </div>
                {errors.preferredDate && (
                  <p className="text-xs text-red-700 mt-1">{errors.preferredDate.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-time"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Preferred Time (ET) *
                </label>
                <select
                  id="booking-time"
                  {...register("preferredTimeWindow")}
                  className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                >
                  <option>Morning (10:00 AM – 1:00 PM)</option>
                  <option>Afternoon (1:00 PM – 4:30 PM)</option>
                  <option>Evening (4:30 PM – 8:00 PM)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Full Name *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  {...register("name")}
                  placeholder="Your name"
                  className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                />
                {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
                >
                  Phone Number *
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  {...register("phone")}
                  placeholder="+1 (551) 000-0000"
                  className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
                />
                {errors.phone && (
                  <p className="text-xs text-red-700 mt-1">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-email"
                className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
              >
                Email Address *
              </label>
              <input
                id="booking-email"
                type="email"
                {...register("email")}
                placeholder="you@example.com"
                className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
              />
              {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
              >
                Notes or Hair / Skin Preferences (Optional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                {...register("notes")}
                placeholder="Share any styling notes, hair length details, or questions..."
                className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm text-[#24201D] focus:border-[#49260F] focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-3 pt-1">
              <input
                id="booking-policy"
                type="checkbox"
                {...register("policyAccepted")}
                className="mt-1 h-4 w-4 accent-[#49260F]"
              />
              <label htmlFor="booking-policy" className="text-xs text-[#75675E] leading-relaxed">
                I acknowledge that this is an appointment request (pending confirmation) and have
                reviewed the{" "}
                <a href="/booking-policy" className="underline text-[#49260F]">
                  Booking &amp; Cancellation Policy
                </a>
                .
              </label>
            </div>
            {errors.policyAccepted && (
              <p className="text-xs text-red-700">{errors.policyAccepted.message}</p>
            )}

            {submitStatus === "error" && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                {serverMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitStatus === "submitting"}
              className="w-full bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] disabled:opacity-60 py-4 px-6 text-xs uppercase tracking-[0.16em] font-medium transition-colors cursor-pointer"
            >
              {submitStatus === "submitting" ? "Sending Request..." : "Submit Appointment Request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
