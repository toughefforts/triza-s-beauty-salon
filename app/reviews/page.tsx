import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { CLIENT_EXPERIENCE_HIGHLIGHTS, REPUTATION_NOTE } from "@/content/reviews";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "Customer Reviews & Experiences | Triza’s Beauty Salon",
  description:
    "Read guest experience highlights and visit Triza’s Beauty Salon’s official Google Business Profile in Jersey City, NJ.",
  path: "/reviews",
});

const APPRECIATED_THEMES = [
  {
    num: "01",
    title: "Precision Eyebrow Threading",
    description:
      "Guests frequently note clean, balanced brow shaping that respects natural fullness and feels gentle on sensitive skin.",
  },
  {
    num: "02",
    title: "Consultation-First Hair Care",
    description:
      "Women and men appreciate taking a moment to talk through length, layers, and everyday styling before a cut or blowout begins.",
  },
  {
    num: "03",
    title: "Calm Third-Floor Setting",
    description:
      "Tucked on the third floor in Journal Square, the suite offers a quieter, more personal atmosphere than busy street-level chains.",
  },
  {
    num: "04",
    title: "Full-Service Convenience",
    description:
      "Being able to pair hair care, brow threading, facials, waxing, and nail care in one Jersey City visit makes self-care effortless.",
  },
];

export default function ReviewsPage() {
  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-4">
              <p className="editorial-eyebrow text-[#C9974D]">Guest Reputation</p>
              <AnimatedHeading
                as="h1"
                className="font-serif font-normal text-[#49260F] leading-[1.03]"
                style={{ fontSize: "var(--text-hero)" }}
              >
                Beautiful Experiences, <span className="italic">Shared.</span>
              </AnimatedHeading>
              <p className="text-base text-[#75675E] leading-relaxed">{REPUTATION_NOTE}</p>
            </div>

            <a
              href={BUSINESS_CONFIG.primaryLocation.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] px-6 py-4 text-xs uppercase tracking-[0.16em] font-medium self-start md:self-auto"
            >
              <span>Read Reviews on Google</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {CLIENT_EXPERIENCE_HIGHLIGHTS.map((item) => (
              <blockquote
                key={item.id}
                className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-[#C9974D]">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="font-serif text-2xl text-[#49260F] italic leading-relaxed">
                    “{item.quote}”
                  </p>
                </div>
                <footer className="pt-4 border-t border-[#DFD5CA]/70 text-xs text-[#75675E] flex items-center justify-between">
                  <span className="font-medium text-[#24201D]">{item.serviceCategory}</span>
                  <span>{item.platform}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* What Guests Appreciate Most */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">Verified Experience Themes</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              What Guests <span className="italic">Appreciate Most</span>
            </AnimatedHeading>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {APPRECIATED_THEMES.map((theme) => (
              <div key={theme.num} className="bg-[#F9F6F0] border border-[#DFD5CA] p-8 space-y-3">
                <span className="font-serif italic text-2xl text-[#C9974D]">{theme.num}</span>
                <h3 className="font-serif text-3xl text-[#49260F]">{theme.title}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{theme.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Share Your Visit */}
      <section className="py-16 lg:py-20 bg-[#F9F6F0]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">Recently Visited Us?</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
              We Value Honest Feedback From Every Guest
            </h2>
            <p className="text-sm sm:text-base text-[#75675E] leading-relaxed max-w-2xl">
              If you recently visited our Jersey City salon, you can share your experience on our
              official Google Business Profile or send a private note directly to our team.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <BookingCTA label="Book a Visit" variant="primary" />
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-[#49260F]/35 px-6 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F]"
            >
              <span>Send Private Note</span>
            </Link>
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
