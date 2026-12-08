import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Booking & Cancellation Policy | Triza’s Beauty Salon",
  description: "Appointment booking and cancellation guidelines for Triza’s Beauty Salon.",
  path: "/booking-policy",
});

export default function BookingPolicyPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0]">
      <div className="editorial-container max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="editorial-eyebrow text-[#C9974D]">Salon Guidelines · Draft Pending Approval</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#49260F]">
            Booking &amp; Cancellation Policy
          </h1>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-6 text-sm text-[#24201D]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Appointment Requests &amp; Confirmations</h2>
            <p>
              Appointments booked through our Square portal are governed by the confirmation
              details shown at checkout. Requests submitted via our website enquiry form are pending
              until confirmed by our Jersey City salon desk.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Rescheduling &amp; Cancellations</h2>
            <p>
              If your plans change, please notify us as early as possible by calling{" "}
              <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline text-[#49260F]">
                {BUSINESS_CONFIG.contact.primaryPhone}
              </a>{" "}
              so we can adjust your reservation and accommodate other guests.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Arrival &amp; Time Zone</h2>
            <p>
              All appointment times are scheduled in Eastern Time ({BUSINESS_CONFIG.timeZone}). We
              recommend arriving 5–10 minutes early to locate Suite 315 B on the third floor.
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
