"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/content/services";
import { ServiceSlug } from "@/types/salon";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingCTA } from "@/components/ui/BookingCTA";

gsap.registerPlugin(ScrollTrigger);

const DISCOVERY_MEDIA: Record<ServiceSlug, { src: string; alt: string }> = {
  "hair-care": {
    src: "/images/discovery/discovery-hair-1.webp",
    alt: "Salon hairstylist performing a tailored haircut and blowout",
  },
  "eyebrows-eyelashes": {
    src: "/images/discovery/discovery-brows-1.webp",
    alt: "Precision eyebrow and eyelash beauty close-up",
  },
  "facials-skin-care": {
    src: "/images/discovery/discovery-facial-1.webp",
    alt: "Relaxing spa facial skin care session in warm light",
  },
  "nail-care": {
    src: "/images/discovery/discovery-nails-1.webp",
    alt: "Gel manicure curing and nail care craftsmanship",
  },
  "waxing-body-care": {
    src: "/images/discovery/discovery-waxing-1.webp",
    alt: "Calm spa body care and skin preparation ritual",
  },
  "makeup-styling": {
    src: "/images/discovery/discovery-makeup-1.webp",
    alt: "Makeup artist applying soft-glam occasion makeup",
  },
};

export function ServiceShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeService = SERVICE_CATEGORIES[activeIndex];
  const activeMedia = DISCOVERY_MEDIA[activeService.slug];
  const sectionRef = useRef<HTMLElement | null>(null);
  const previewImageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".service-index-row", {
        x: -16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const media = previewImageRef.current;
    if (!media) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.fromTo(
      media,
      { clipPath: "inset(6% 0% 6% 0%)", opacity: 0.75, scale: 1.04 },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        opacity: 1,
        scale: 1,
        duration: 0.55,
        ease: "power3.out",
        clearProps: "clipPath,transform,opacity",
      }
    );
  }, [activeService.slug]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="service-discovery-heading"
      className="py-20 lg:py-28 bg-[#FFFFFF] border-y border-[#DFD5CA]"
    >
      <div className="editorial-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 lg:mb-16">
          <div className="space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">Immersive Service Discovery</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.05]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Discover the Art of <span className="italic">Self-Care</span>
            </AnimatedHeading>
          </div>
          <Link
            href="/services"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D] hover:border-[#C9974D] transition-colors self-start md:self-auto"
          >
            <span>Explore All Services</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Interactive Vertical Service Index */}
          <div
            role="tablist"
            aria-label="Beauty service categories"
            className="lg:col-span-5 divide-y divide-[#DFD5CA] border-y border-[#DFD5CA]"
          >
            {SERVICE_CATEGORIES.map((category, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={category.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`service-index-row w-full text-left py-5 px-3 transition-all duration-300 flex items-baseline justify-between gap-4 cursor-pointer ${
                    isSelected ? "bg-[#F9F6F0] pl-5" : "hover:bg-[#F9F6F0]/60"
                  }`}
                >
                  <div className="flex items-baseline gap-4">
                    <span
                      className={`text-xs tracking-[0.18em] font-medium ${
                        isSelected ? "text-[#C9974D]" : "text-[#75675E]"
                      }`}
                    >
                      {category.index}
                    </span>
                    <span
                      className={`font-serif text-2xl sm:text-3xl transition-colors ${
                        isSelected ? "text-[#49260F] italic" : "text-[#24201D]"
                      }`}
                    >
                      {category.title}
                    </span>
                  </div>
                  <ArrowUpRight
                    className={`h-4 w-4 shrink-0 transition-all duration-300 ${
                      isSelected
                        ? "text-[#49260F] opacity-100 translate-x-0"
                        : "text-[#75675E] opacity-40"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Active Editorial Preview */}
          <div
            role="tabpanel"
            aria-label={activeService.title}
            className="lg:col-span-7 grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-[#F9F6F0] p-6 sm:p-8 border border-[#DFD5CA]"
          >
            <div
              ref={previewImageRef}
              className="md:col-span-6 relative aspect-[4/5] overflow-hidden bg-[#E7D8CB]/50 group"
            >
              <Image
                key={activeService.slug}
                src={activeMedia.src}
                alt={activeMedia.alt}
                fill
                sizes="(max-width: 768px) 100vw, 35vw"
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </div>

            <div className="md:col-span-6 space-y-5">
              <p className="editorial-eyebrow text-[#C9974D]">{activeService.eyebrow}</p>
              <h3 className="font-serif text-3xl sm:text-4xl text-[#49260F] leading-tight">
                {activeService.title}
              </h3>
              <p className="text-sm sm:text-base text-[#24201D]/85 leading-relaxed">
                {activeService.summary}
              </p>

              <ul className="space-y-1.5 pt-1 border-t border-[#DFD5CA]">
                {activeService.treatments.slice(0, 3).map((t) => (
                  <li key={t.id} className="text-xs text-[#75675E] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C9974D]" aria-hidden="true" />
                    <span>{t.name}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3">
                <BookingCTA
                  label={`Book ${activeService.shortTitle}`}
                  categorySlug={activeService.slug}
                  variant="primary"
                  className="px-5 py-3.5 text-xs"
                />
                <Link
                  href={`/services/${activeService.slug}`}
                  className="group inline-flex items-center justify-center gap-1.5 border border-[#49260F]/30 px-5 py-3.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F] transition-colors"
                >
                  <span>View Details</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
