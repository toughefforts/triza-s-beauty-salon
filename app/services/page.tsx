import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ServiceDirectoryClient } from "@/components/services/ServiceDirectoryClient";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "Beauty Services & Treatment Menu in Jersey City, NJ",
  description:
    "Explore hair care, eyebrow threading, facials, manicures, pedicures, waxing, and occasion makeup at Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/services",
});

const CONSULTATION_NOTES = [
  {
    num: "01",
    title: "Personalized Pricing",
    copy: "Hair coloring, straightening, extensions, and specialty treatments vary by hair length, density, and product usage. Quotes are always confirmed clearly before we start.",
  },
  {
    num: "02",
    title: "Women & Men Welcomed",
    copy: "Our haircuts, brow threading, facials, waxing, and nail care services are tailored for both women and men in a comfortable Journal Square suite.",
  },
  {
    num: "03",
    title: "Direct Desk Assistance",
    copy: "Unsure which facial or hair treatment fits best? Call our salon before booking and our team will help you choose the right appointment.",
  },
];

const SERVICE_FAQS = [
  {
    q: "Why do some services list “Contact for Pricing” or “Request a Consultation”?",
    a: "Rather than publishing misleading flat rates, we confirm exact pricing based on your hair length, density, color history, or custom occasion needs before your treatment begins.",
  },
  {
    q: "Can I combine multiple services in one visit?",
    a: "Yes—many guests pair eyebrow threading with a haircut, blowout, facial, or manicure. Mention all desired services when booking or calling so we can reserve enough time.",
  },
  {
    q: "Do you accept walk-ins or appointments only?",
    a: "Appointments are strongly recommended—especially on evenings and weekends—to guarantee your preferred time. Call us to check same-day availability.",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-8">
          <div className="space-y-4 max-w-3xl">
            <p className="editorial-eyebrow text-[#C9974D]">Service Directory · Jersey City</p>
            <AnimatedHeading
              as="h1"
              className="font-serif font-normal text-[#49260F] leading-[1.03]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              Tailored Beauty <span className="italic">Treatments</span>
            </AnimatedHeading>
            <p className="text-base sm:text-lg text-[#75675E] leading-relaxed">
              Every service at Triza’s Beauty Salon begins with a personal consultation. Browse our
              categories below or contact us at{" "}
              <a
                href={BUSINESS_CONFIG.contact.primaryPhoneHref}
                className="underline text-[#49260F]"
              >
                {BUSINESS_CONFIG.contact.primaryPhone}
              </a>{" "}
              to confirm pricing for your hair length, skin needs, or occasion timeline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {CONSULTATION_NOTES.map((note) => (
              <div key={note.num} className="bg-[#FFFFFF] border border-[#DFD5CA] p-6 space-y-2">
                <span className="font-serif italic text-xl text-[#C9974D]">{note.num}</span>
                <h2 className="font-serif text-2xl text-[#49260F]">{note.title}</h2>
                <p className="text-xs sm:text-sm text-[#75675E] leading-relaxed">{note.copy}</p>
              </div>
            ))}
          </div>

          <div className="pt-4">
            <ServiceDirectoryClient />
          </div>
        </div>
      </section>

      {/* Service FAQs */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Before Your Visit</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Service &amp; Consultation <span className="italic">FAQs</span>
            </AnimatedHeading>
            <p className="text-sm text-[#75675E] leading-relaxed">
              Have a specific question about preparation, hair length, or occasion packages? Review
              our guidelines below or reach out directly.
            </p>
            <Link
              href="/booking-policy"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D]"
            >
              <span>Read Booking &amp; Cancellation Policy</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#DFD5CA] border-y border-[#DFD5CA]">
            {SERVICE_FAQS.map((faq) => (
              <div key={faq.q} className="py-6 space-y-2">
                <h3 className="font-serif text-2xl text-[#49260F]">{faq.q}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
