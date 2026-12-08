import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Users } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { SERVICE_CATEGORIES } from "@/content/services";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "About Us | Triza’s Beauty Salon in Jersey City, NJ",
  description:
    "Learn about Triza’s Beauty Salon in Journal Square, Jersey City—our personalized approach to hair care, eyebrow threading, facials, nails, and grooming for women and men.",
  path: "/about",
});

const SALON_STANDARDS = [
  {
    step: "01",
    title: "Listen & Assess First",
    copy: "Before any scissors, tint, or skincare step, we take time to understand your natural hair texture, skin sensitivity, and daily routine.",
  },
  {
    step: "02",
    title: "Transparent Consultation",
    copy: "We discuss realistic outcomes, appointment timing, and any length or product adjustments clearly upfront so there are never surprises.",
  },
  {
    step: "03",
    title: "Unhurried Craftsmanship",
    copy: "Our third-floor Journal Square suite is designed to feel calm and personal—whether you are stopping in for brow threading or a full afternoon refresh.",
  },
  {
    step: "04",
    title: "Practical Home Guidance",
    copy: "You leave with straightforward maintenance tips so your haircut, brow shape, skin glow, or manicure lasts gracefully between visits.",
  },
];

export default function AboutPage() {
  const loc = BUSINESS_CONFIG.primaryLocation;

  return (
    <>
      {/* Editorial Hero */}
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="editorial-eyebrow text-[#C9974D]">Our Story · Jersey City</p>
            <AnimatedHeading
              as="h1"
              className="font-serif font-normal text-[#49260F] leading-[1.03]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              The Art of Feeling <span className="italic">Beautiful</span>
            </AnimatedHeading>
            <p className="text-base sm:text-lg text-[#24201D]/85 leading-relaxed">
              Triza’s Beauty Salon was created as a calm, welcoming personal-care destination in
              the heart of Journal Square, Jersey City. We believe beauty care should feel personal,
              unhurried, and deeply restorative—never rushed or one-size-fits-all.
            </p>
            <p className="text-sm sm:text-base text-[#75675E] leading-relaxed">
              Welcoming both women and men, our third-floor suite brings together hair cutting and
              coloring, precision eyebrow threading, specialist facials, nail care, waxing, and
              occasion styling under one roof.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <BookingCTA label="Book an Appointment" variant="primary" />
              <Link
                href="/services"
                className="inline-flex items-center gap-2 border border-[#49260F]/35 px-7 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F] font-medium"
              >
                <span>Explore Services</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EditorialImage
              src="/images/about/trizas-salon-interior-concept.webp"
              alt="Warm, illuminated salon interior with styling mirrors and chairs"
              priority
              aspectClass="aspect-[4/5]"
              sizes="(max-width: 1024px) 100vw, 45vw"
              parallax
            />
          </div>
        </div>
      </section>

      {/* Key Salon Facts Strip */}
      <section className="bg-[#FFFFFF] border-b border-[#DFD5CA] py-8">
        <div className="editorial-container grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">Location</p>
              <p className="font-serif text-xl text-[#49260F]">Journal Square, Jersey City</p>
              <p className="text-xs text-[#75675E]">{loc.street}, {loc.suite}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Users className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">Who We Welcome</p>
              <p className="font-serif text-xl text-[#49260F]">{BUSINESS_CONFIG.contact.audience}</p>
              <p className="text-xs text-[#75675E]">Tailored personal care for every guest</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">Hours</p>
              <p className="font-serif text-xl text-[#49260F]">Mon–Sat 10 AM – 8 PM</p>
              <p className="text-xs text-[#75675E]">Sunday 10 AM – 7 PM (confirm ahead)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Brand Pillars */}
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">What Guides Every Visit</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Our Three <span className="italic">Pillars</span>
            </AnimatedHeading>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: "01",
                title: "Personal Attention",
                text: "Every appointment begins with listening—understanding your hair texture, skin comfort, and how much time you spend styling at home.",
              },
              {
                num: "02",
                title: "Thoughtful Craft",
                text: "From gentle cotton-thread brow shaping to layered haircuts and sheer manicures, we focus on clean technique and lasting balance.",
              },
              {
                num: "03",
                title: "A Welcoming Space",
                text: "Conveniently located at 3000 John F. Kennedy Blvd, Suite 315 B in Journal Square, our salon offers a quiet retreat above the bustle.",
              },
            ].map((pillar) => (
              <div key={pillar.num} className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-3">
                <span className="font-serif italic text-2xl text-[#C9974D]">{pillar.num}</span>
                <h3 className="font-serif text-3xl text-[#49260F]">{pillar.title}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{pillar.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Consultation-First Approach */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF] border-b border-[#DFD5CA]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <EditorialImage
              src="/images/discovery/discovery-facial-1.webp"
              alt="Calm facial skincare treatment at Triza's Beauty Salon"
              aspectClass="aspect-[4/5]"
              sizes="(max-width: 1024px) 100vw, 40vw"
            />
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-3">
              <p className="editorial-eyebrow text-[#C9974D]">The Triza’s Standard</p>
              <AnimatedHeading
                as="h2"
                className="font-serif font-normal text-[#49260F] leading-[1.06]"
                style={{ fontSize: "var(--text-h2)" }}
              >
                Consultation-First <span className="italic">Care</span>
              </AnimatedHeading>
              <p className="text-sm sm:text-base text-[#75675E] leading-relaxed max-w-xl">
                Great beauty results rarely happen by accident. Our four-step rhythm keeps every
                service intentional, comfortable, and tailored to you.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {SALON_STANDARDS.map((item) => (
                <div key={item.step} className="bg-[#F9F6F0] border border-[#DFD5CA] p-6 space-y-2">
                  <span className="font-serif italic text-xl text-[#C9974D]">{item.step}</span>
                  <h3 className="font-serif text-2xl text-[#49260F]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#75675E] leading-relaxed">{item.copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Six Core Disciplines */}
      <section className="py-16 lg:py-24 bg-[#F9F6F0]">
        <div className="editorial-container space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="editorial-eyebrow text-[#C9974D]">Under One Roof</p>
              <AnimatedHeading
                as="h2"
                className="font-serif font-normal text-[#49260F] leading-[1.06]"
                style={{ fontSize: "var(--text-h2)" }}
              >
                Six Beauty <span className="italic">Disciplines</span>
              </AnimatedHeading>
            </div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D]"
            >
              <span>View Arrival &amp; Entrance Guide</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/services/${cat.slug}`}
                className="group bg-[#FFFFFF] border border-[#DFD5CA] p-6 flex flex-col justify-between gap-4 hover:border-[#49260F] transition-colors"
              >
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#C9974D]">
                    {cat.index}
                  </p>
                  <h3 className="font-serif text-2xl text-[#49260F] group-hover:italic">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#75675E] leading-relaxed">{cat.summary}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium">
                  <span>Explore {cat.shortTitle}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
