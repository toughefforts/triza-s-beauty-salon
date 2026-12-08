"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Phone } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";

gsap.registerPlugin(ScrollTrigger);

export function FinalConversionSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".final-cta-item", {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#49260F] text-[#F9F6F0] py-24 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 border border-[#C9974D]/25"
      />
      <div className="editorial-container relative z-10 text-center max-w-3xl mx-auto space-y-7">
        <p className="final-cta-item editorial-eyebrow text-[#C9974D]">
          Triza’s Beauty Salon · Jersey City
        </p>
        <AnimatedHeading
          as="h2"
          className="font-serif font-normal text-[#F9F6F0] leading-[1.04]"
          style={{ fontSize: "var(--text-h2)" }}
        >
          Your Next Beautiful Moment <span className="italic text-[#E7D8CB]">Starts Here.</span>
        </AnimatedHeading>
        <p className="final-cta-item text-base sm:text-lg text-[#F9F6F0]/80 leading-relaxed max-w-xl mx-auto">
          Make time for yourself. Discover personalized beauty services and book your next visit to
          Triza’s Beauty Salon.
        </p>

        <div className="final-cta-item flex flex-wrap items-center justify-center gap-4 pt-3">
          <BookingCTA label="Book Your Appointment" variant="light" />
          <a
            href={BUSINESS_CONFIG.contact.primaryPhoneHref}
            className="inline-flex items-center gap-2 border border-[#F9F6F0]/40 px-7 py-4 text-sm uppercase tracking-[0.12em] font-medium text-[#F9F6F0] hover:bg-[#F9F6F0]/10 transition-all duration-300 hover:-translate-y-0.5"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call the Salon</span>
          </a>
        </div>
      </div>
    </section>
  );
}
