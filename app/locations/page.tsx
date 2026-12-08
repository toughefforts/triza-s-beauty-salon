import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Clock, ArrowUpRight, Info, Train } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "Salon Location & Hours in Jersey City, NJ",
  description:
    "Visit Triza’s Beauty Salon at 3000 John F. Kennedy Blvd, Third Floor, Suite 315 B, Jersey City, NJ 07306. View opening hours and entrance directions.",
  path: "/locations",
});

const ARRIVAL_STEPS = [
  {
    step: "01",
    title: "Find 3000 John F. Kennedy Blvd",
    detail: "Located right in Journal Square, Jersey City—an easy walk from the Journal Square PATH station.",
  },
  {
    step: "02",
    title: "Use the Entrance Behind the Grocery Area",
    detail: "Walk past the storefront to the building access located behind the grocery shopping area.",
  },
  {
    step: "03",
    title: "Head Up to Third Floor, Suite 315 B",
    detail: "Take the stairs or elevator to the third floor and follow the suite numbers to Suite 315 B.",
  },
];

export default function LocationsPage() {
  const loc = BUSINESS_CONFIG.primaryLocation;
  const secondary = BUSINESS_CONFIG.secondaryLocationNote;

  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12">
          <div className="max-w-2xl space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Locations &amp; Hours</p>
            <AnimatedHeading
              as="h1"
              className="font-serif font-normal text-[#49260F] leading-[1.03]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              Jersey City <span className="italic">Flagship</span>
            </AnimatedHeading>
            <p className="text-base text-[#75675E] leading-relaxed">
              Conveniently situated in Journal Square, Jersey City—minutes from the Journal Square
              PATH station and major Kennedy Boulevard bus routes.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-6">
              <p className="editorial-eyebrow text-[#C9974D]">Verified Active Salon</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">{loc.name}</h2>

              <div className="space-y-4 text-sm text-[#24201D] pt-2 border-t border-[#DFD5CA]">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{loc.fullAddress}</p>
                    <p className="text-xs text-[#75675E] mt-1">{loc.entranceInstructions}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-[#C9974D] shrink-0" aria-hidden="true" />
                  <a
                    href={loc.phoneHref}
                    className="font-medium text-[#49260F] hover:text-[#C9974D]"
                  >
                    {loc.phone}
                  </a>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                  <ul className="space-y-1.5 w-full max-w-md">
                    {loc.hours.map((entry) => (
                      <li key={entry.day} className="flex justify-between gap-4 text-xs sm:text-sm">
                        <span className="font-medium text-[#49260F]">{entry.day}</span>
                        <span className="text-[#75675E]">{entry.hours}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-3">
                <BookingCTA label="Book Appointment" variant="primary" />
                <a
                  href={loc.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#49260F]/35 px-6 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F]"
                >
                  <span>Get Directions</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#E7D8CB]/35 border border-[#DFD5CA] p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F]">
                  <Info className="h-4 w-4 text-[#C9974D]" aria-hidden="true" />
                  <span>Branch Verification Notice</span>
                </div>
                <h2 className="font-serif text-2xl text-[#49260F]">Passaic Inquiry Note</h2>
                <p className="text-sm text-[#75675E] leading-relaxed">{secondary.note}</p>
                <p className="text-xs text-[#75675E]">
                  Previously advertised address: {secondary.address} · {secondary.phone}
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-3">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C9974D]">
                  <Train className="h-4 w-4" aria-hidden="true" />
                  <span>Neighborhoods Nearby</span>
                </div>
                <h3 className="font-serif text-2xl text-[#49260F]">Serving Jersey City</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">
                  Welcoming guests from Journal Square, McGinley Square, The Heights, Bergen-Lafayette,
                  Downtown Jersey City, and neighboring Hudson County communities.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Arrival Guide */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF]">
        <div className="editorial-container space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">First-Time Visit Guide</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Finding Suite <span className="italic">315 B</span>
            </AnimatedHeading>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ARRIVAL_STEPS.map((item) => (
              <div key={item.step} className="bg-[#F9F6F0] border border-[#DFD5CA] p-7 space-y-2.5">
                <span className="font-serif italic text-2xl text-[#C9974D]">{item.step}</span>
                <h3 className="font-serif text-2xl text-[#49260F]">{item.title}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D]"
            >
              <span>Need Help Finding Us? Contact the Salon</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
