"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";

gsap.registerPlugin(ScrollTrigger);

export function BrandStorySplit() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".story-reveal", {
        y: 20,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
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

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#F9F6F0]">
      <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div className="lg:col-span-5 relative">
          <EditorialImage
            src="/images/about/trizas-salon-interior-concept.webp"
            alt="Serene salon interior detail with warm ivory towels and apothecary bottles"
            aspectClass="aspect-[4/5]"
            sizes="(max-width: 1024px) 100vw, 40vw"
            parallax
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -bottom-5 -right-5 w-36 h-36 border border-[#C9974D]/50 -z-10"
          />
        </div>

        <div className="lg:col-span-7 lg:pl-6 space-y-6">
          <p className="story-reveal editorial-eyebrow text-[#C9974D]">The Triza’s Philosophy</p>
          <AnimatedHeading
            as="h2"
            className="font-serif font-normal text-[#49260F] leading-[1.05]"
            style={{ fontSize: "var(--text-h2)" }}
          >
            Your Beauty. <span className="italic">Your Moment.</span>
          </AnimatedHeading>
          <div className="story-reveal gold-hairline w-24" aria-hidden="true" />
          <p className="story-reveal text-base sm:text-lg text-[#24201D]/85 leading-relaxed max-w-xl">
            At Triza’s Beauty Salon, beauty is more than a treatment. It is a moment to feel
            refreshed, confident, and cared for. From everyday grooming to special-occasion
            styling, discover beauty services tailored to your individual preferences.
          </p>
          <p className="story-reveal text-sm sm:text-base text-[#75675E] leading-relaxed max-w-xl">
            Tucked quietly on the third floor in Journal Square, our Jersey City salon welcomes
            both women and men for unhurried consultations across hair, brows, skin, nails, and
            waxing.
          </p>
          <div className="story-reveal pt-2">
            <Link
              href="/about"
              className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#49260F] font-medium border-b border-[#49260F]/40 pb-1.5 hover:border-[#C9974D] hover:text-[#C9974D] transition-colors"
            >
              <span>Discover Our Story</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
