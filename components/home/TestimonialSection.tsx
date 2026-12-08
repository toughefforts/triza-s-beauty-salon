"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Star } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { CLIENT_EXPERIENCE_HIGHLIGHTS, REPUTATION_NOTE } from "@/content/reviews";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";

gsap.registerPlugin(ScrollTrigger);

export function TestimonialSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".review-card", {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".review-grid",
          start: "top 86%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#F9F6F0]">
      <div className="editorial-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-3 max-w-xl">
            <p className="editorial-eyebrow text-[#C9974D]">Client Experiences</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Beautiful Experiences, <span className="italic">Shared.</span>
            </AnimatedHeading>
            <p className="text-sm text-[#75675E] leading-relaxed">{REPUTATION_NOTE}</p>
          </div>

          <a
            href={BUSINESS_CONFIG.primaryLocation.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F] border border-[#49260F]/35 px-5 py-3 hover:bg-[#49260F] hover:text-[#F9F6F0] transition-colors self-start md:self-auto"
          >
            <span>View Google Business Profile</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>

        <div className="review-grid grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {CLIENT_EXPERIENCE_HIGHLIGHTS.map((review) => (
            <blockquote
              key={review.id}
              className="review-card bg-[#FFFFFF] border border-[#DFD5CA] p-8 flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-[#C9974D]" aria-label="Highlighted guest experience">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="font-serif text-xl sm:text-2xl text-[#49260F] leading-relaxed italic">
                  “{review.quote}”
                </p>
              </div>
              <footer className="pt-4 border-t border-[#DFD5CA]/70 text-xs text-[#75675E] flex items-center justify-between gap-2">
                <span className="font-medium text-[#24201D]">{review.serviceCategory}</span>
                <span>{review.platform}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
