import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";
import { getPublicBookingCatalog } from "@/lib/booking/catalog-cache";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingClient } from "@/components/booking/BookingClient";

export const dynamic = "force-dynamic";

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
    text: `All appointment times are shown in Jersey City local time (${BUSINESS_CONFIG.timeZone}, Eastern Time).`,
  },
  {
    num: "02",
    title: "Pay at Salon & Custom Quotes",
    text: "No prepayment is required online. Color services, hair straightening, and custom requests are finalized during consultation.",
  },
  {
    num: "03",
    title: "Arrival & Rescheduling",
    text: `Please arrive 5–10 minutes early to reach ${BUSINESS_CONFIG.primaryLocation.suite} (entrance behind Grocery Square).`,
  },
];

export default async function BookPage({ searchParams }: BookPageProps) {
  const [{ category, treatment }, initialCatalog] = await Promise.all([
    searchParams,
    getPublicBookingCatalog(),
  ]);

  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12 pb-16 lg:pb-0">
          <div className="max-w-2xl space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Appointments · Jersey City, NJ</p>
            <AnimatedHeading
              as="h1"
              className="font-serif font-normal text-[#49260F] leading-[1.03]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              Your Beauty <span className="italic">Appointment</span>
            </AnimatedHeading>
            <p className="text-base text-[#75675E] leading-relaxed">
              A little time, just for you. Reserve your visit directly with our Journal Square salon.
            </p>
          </div>

          <BookingClient
            initialCategory={category}
            initialTreatment={treatment}
            initialCatalog={initialCatalog}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#DFD5CA]">
            {BOOKING_NOTES.map((note) => (
              <div key={note.num} className="space-y-2">
                <span className="font-serif text-sm text-[#C9974D]">{note.num}</span>
                <h3 className="font-serif text-xl text-[#49260F]">{note.title}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{note.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
