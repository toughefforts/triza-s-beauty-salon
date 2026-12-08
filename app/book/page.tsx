import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingClient } from "@/components/booking/BookingClient";

export const metadata: Metadata = buildMetadata({
  title: "Book an Appointment in Jersey City, NJ",
  description:
    "Schedule your hair, eyebrow threading, facial, manicure, pedicure, waxing, or makeup appointment at Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/book",
});

interface BookPageProps {
  searchParams: Promise<{ category?: string; treatment?: string }>;
}

const BOOKING_NOTES = [
  {
    num: "01",
    title: "Eastern Time Scheduling",
    text: `All appointments are scheduled in Eastern Time (${BUSINESS_CONFIG.timeZone}) at our Journal Square, Jersey City flagship.`,
  },
  {
    num: "02",
    title: "Consultation & Custom Quotes",
    text: "Color services, hair straightening, nail extensions, and bridal inquiries are finalized after assessing hair length, density, or custom preferences.",
  },
  {
    num: "03",
    title: "Arrival & Rescheduling",
    text: "Please arrive 5–10 minutes early to reach Third Floor, Suite 315 B. If your plans change, call us as soon as possible so we can adjust your reservation.",
  },
];

export default async function BookPage({ searchParams }: BookPageProps) {
  const { category, treatment } = await searchParams;

  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12">
          <div className="max-w-2xl space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Appointments · Jersey City, NJ</p>
            <AnimatedHeading
              as="h1"
              className="font-serif font-normal text-[#49260F] leading-[1.03]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              Book Your <span className="italic">Visit</span>
            </AnimatedHeading>
            <p className="text-base text-[#75675E] leading-relaxed">
              Reserve online through our Square booking site, call our Journal Square desk directly,
              or submit an appointment request below.
            </p>
          </div>

          <BookingClient initialCategory={category} initialTreatment={treatment} />
        </div>
      </section>

      {/* Before You Book Guide */}
      <section className="py-16 lg:py-20 bg-[#FFFFFF]">
        <div className="editorial-container space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="editorial-eyebrow text-[#C9974D]">Helpful Details</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
                Before You Book
              </h2>
            </div>
            <Link
              href="/booking-policy"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D] self-start sm:self-auto"
            >
              <span>Full Booking &amp; Cancellation Policy</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BOOKING_NOTES.map((note) => (
              <div key={note.num} className="bg-[#F9F6F0] border border-[#DFD5CA] p-7 space-y-2">
                <span className="font-serif italic text-xl text-[#C9974D]">{note.num}</span>
                <h3 className="font-serif text-2xl text-[#49260F]">{note.title}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{note.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
