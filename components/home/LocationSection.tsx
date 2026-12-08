"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin, Phone, Clock, Navigation, ArrowUpRight } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { trackEvent } from "@/lib/analytics";

gsap.registerPlugin(ScrollTrigger);

export function LocationSection() {
  const [mapLoaded, setMapLoaded] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const loc = BUSINESS_CONFIG.primaryLocation;

  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    "3000 John F. Kennedy Blvd, Jersey City, NJ 07306"
  )}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".location-reveal", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 82%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#F9F6F0]">
      <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Details */}
        <div className="lg:col-span-6 space-y-6">
          <p className="location-reveal editorial-eyebrow text-[#C9974D]">
            Visit Us · Journal Square
          </p>
          <AnimatedHeading
            as="h2"
            className="font-serif font-normal text-[#49260F] leading-[1.06]"
            style={{ fontSize: "var(--text-h2)" }}
          >
            Your Beauty Destination in <span className="italic">Jersey City</span>
          </AnimatedHeading>

          <div className="location-reveal space-y-5 pt-2 border-t border-[#DFD5CA]">
            <div className="flex items-start gap-3.5">
              <MapPin className="h-5 w-5 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-medium text-[#49260F]">{loc.name}</p>
                <p className="text-sm text-[#24201D]">{loc.fullAddress}</p>
                <p className="text-xs text-[#75675E] mt-1">{loc.entranceInstructions}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Phone className="h-5 w-5 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <a
                  href={loc.phoneHref}
                  onClick={() => trackEvent("phone_click", { location: "homepage_location" })}
                  className="text-base font-medium text-[#49260F] hover:text-[#C9974D] transition-colors"
                >
                  {loc.phone}
                </a>
                <p className="text-xs text-[#75675E]">
                  Alternate listed line: {BUSINESS_CONFIG.contact.secondaryPhone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Clock className="h-5 w-5 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm text-[#24201D] space-y-1">
                <p>Monday – Saturday: 10:00 AM – 8:00 PM</p>
                <p>Sunday: 10:00 AM – 7:00 PM (please call ahead to confirm)</p>
              </div>
            </div>
          </div>

          <div className="location-reveal flex flex-wrap items-center gap-3 pt-2">
            <BookingCTA label="Book Appointment" variant="primary" />
            <a
              href={loc.phoneHref}
              onClick={() => trackEvent("phone_click", { location: "location_cta" })}
              className="inline-flex items-center gap-2 border border-[#49260F]/35 px-6 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F] hover:bg-[#FFFFFF] transition-all duration-300 hover:-translate-y-0.5 font-medium"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Call Now</span>
            </a>
            <a
              href={loc.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("directions_click", { location: "location_cta" })}
              className="group inline-flex items-center gap-2 border border-[#49260F]/35 px-6 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F] hover:bg-[#FFFFFF] transition-all duration-300 hover:-translate-y-0.5 font-medium"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Get Directions</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* Right Lightweight Map / Salon Aesthetic */}
        <div className="lg:col-span-6 space-y-4">
          <div className="border border-[#DFD5CA] bg-[#FFFFFF] p-3">
            {mapLoaded ? (
              <iframe
                title="Triza’s Beauty Salon — 3000 John F. Kennedy Blvd, Jersey City, NJ"
                src={mapEmbedUrl}
                className="w-full aspect-[4/3] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="relative">
                <EditorialImage
                  src="/images/about/trizas-salon-interior-concept.webp"
                  alt="Triza's Beauty Salon serene interior aesthetic in Jersey City"
                  aspectClass="aspect-[4/3]"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />
                <div className="absolute inset-0 bg-[#24201D]/35 flex flex-col items-center justify-center p-6 text-center">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#F9F6F0] mb-3">
                    3000 John F. Kennedy Blvd · Suite 315 B
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMapLoaded(true);
                      trackEvent("location_view", { action: "load_interactive_map" });
                    }}
                    className="bg-[#F9F6F0] text-[#49260F] hover:bg-[#FFFFFF] px-6 py-3 text-xs uppercase tracking-[0.16em] font-medium transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                  >
                    Load Interactive Map
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
