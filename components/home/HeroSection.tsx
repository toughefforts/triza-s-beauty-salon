"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { BookingCTA } from "@/components/ui/BookingCTA";

gsap.registerPlugin(ScrollTrigger);

interface HeroPortrait {
  id: string;
  src: string;
  alt: string;
  tag: string;
  fromVars: gsap.TweenVars;
  ease: string;
}

const HERO_PORTRAITS: HeroPortrait[] = [
  {
    id: "women-hair",
    src: "/images/hero/trizas-beauty-salon-jersey-city-hero.webp",
    alt: "Editorial beauty portrait of a woman with glossy dark brunette hair in warm ivory light",
    tag: "Women’s Hair & Beauty",
    // 1. Vertical Curtain Reveal
    fromVars: { clipPath: "inset(100% 0% 0% 0%)", scale: 1.07, opacity: 1 },
    ease: "power3.inOut",
  },
  {
    id: "men-grooming",
    src: "/images/hero/trizas-beauty-salon-jersey-city-hero-men.webp",
    alt: "Editorial grooming portrait of a man with neatly styled hair at Triza’s Beauty Salon",
    tag: "Men’s Hair & Grooming",
    // 2. Horizontal Iris Wipe (Left to Right)
    fromVars: { clipPath: "inset(0% 100% 0% 0%)", x: 20, scale: 1.03, opacity: 1 },
    ease: "power3.inOut",
  },
  {
    id: "sleek-styling",
    src: "/images/hero/trizas-hero-sleek-hair.webp",
    alt: "Close-up beauty portrait featuring sleek hair styling and natural makeup",
    tag: "Sleek Styling & Finish",
    // 3. Center Split Unfold
    fromVars: { clipPath: "inset(0% 50% 0% 50%)", scale: 1.05, opacity: 1 },
    ease: "expo.out",
  },
  {
    id: "radiant-skin",
    src: "/images/hero/trizas-hero-radiant-skin.webp",
    alt: "Salon hairstylist performing a smooth blowout and styling session",
    tag: "Hair Styling & Blowouts",
    // 4. Top-Down Silk Veil
    fromVars: { clipPath: "inset(0% 0% 100% 0%)", y: -18, scale: 1.04, opacity: 1 },
    ease: "power3.inOut",
  },
  {
    id: "soft-beauty",
    src: "/images/hero/trizas-hero-soft-beauty.webp",
    alt: "Nail technician shaping and finishing a tailored manicure in the salon",
    tag: "Manicure & Nail Care",
    // 5. Architectural Frame Expand
    fromVars: { clipPath: "inset(8% 8% 8% 8%)", scale: 1.09, opacity: 0 },
    ease: "power2.out",
  },
  {
    id: "mens-style",
    src: "/images/hero/trizas-hero-mens-style.webp",
    alt: "Stylist performing a precision men's haircut and grooming session",
    tag: "Precision Cuts & Grooming",
    // 6. Right-to-Left Glide Wipe
    fromVars: { clipPath: "inset(0% 0% 0% 100%)", x: -20, scale: 1.03, opacity: 1 },
    ease: "power3.inOut",
  },
];

const SLIDE_INTERVAL_MS = 4200;

export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(() => new Set([0]));
  const currentIdxRef = useRef(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const portraitRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const transitionTlRef = useRef<gsap.core.Timeline | null>(null);

  // Initial mount: entrance sequence, parallax, and clean initial slide state
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    // Initialize slide visibility deterministically without React inline style fighting GSAP
    slideRefs.current.forEach((node, idx) => {
      if (!node) return;
      gsap.set(node, {
        opacity: idx === 0 ? 1 : 0,
        zIndex: idx === 0 ? 2 : 0,
        visibility: idx === 0 ? "visible" : "hidden",
        clipPath: "inset(0% 0% 0% 0%)",
        x: 0,
        y: 0,
        scale: 1,
      });
    });

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let ctx: gsap.Context | null = null;
    let played = false;

    const playHeroEntrance = () => {
      if (played) return;
      played = true;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        if (imageWrapRef.current) {
          tl.from(imageWrapRef.current, {
            clipPath: "inset(8% 0% 8% 0%)",
            duration: 1.0,
            clearProps: "clipPath",
          });
        }

        tl.from(
          ".hero-stagger",
          {
            y: 20,
            opacity: 0,
            duration: 0.75,
            stagger: 0.1,
            clearProps: "transform,opacity",
          },
          "-=0.7"
        );

        if (portraitRef.current) {
          gsap.to(portraitRef.current, {
            yPercent: 7,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      }, el);
    };

    if (document.documentElement.dataset.introPending === "true") {
      window.addEventListener("trizas:intro-complete", playHeroEntrance, { once: true });
      const fallback = window.setTimeout(playHeroEntrance, 4300);
      return () => {
        window.removeEventListener("trizas:intro-complete", playHeroEntrance);
        window.clearTimeout(fallback);
        transitionTlRef.current?.kill();
        transitionTlRef.current = null;
        ctx?.revert();
      };
    }

    playHeroEntrance();

    return () => {
      transitionTlRef.current?.kill();
      transitionTlRef.current = null;
      ctx?.revert();
    };
  }, []);

  useEffect(() => {
    const nextIdx = (activeSlide + 1) % HERO_PORTRAITS.length;
    if (loadedSlides.has(nextIdx)) return;
    const timer = window.setTimeout(() => {
      setLoadedSlides((prev) => {
        if (prev.has(nextIdx)) return prev;
        const next = new Set(prev);
        next.add(nextIdx);
        return next;
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [activeSlide, loadedSlides]);

  const transitionToSlide = useCallback((nextIdx: number) => {
    const prevIdx = currentIdxRef.current;
    if (nextIdx === prevIdx) return;

    setLoadedSlides((prev) => {
      if (prev.has(nextIdx)) return prev;
      const next = new Set(prev);
      next.add(nextIdx);
      return next;
    });

    const incoming = slideRefs.current[nextIdx];
    const outgoing = slideRefs.current[prevIdx];
    if (!incoming || !outgoing) return;

    currentIdxRef.current = nextIdx;
    setActiveSlide(nextIdx);

    // Kill any in-progress transition to prevent overlapping tweens or stale callbacks
    if (transitionTlRef.current) {
      transitionTlRef.current.kill();
      transitionTlRef.current = null;
    }

    // Hide every slide except incoming and outgoing so no previous slide can reappear
    slideRefs.current.forEach((node, idx) => {
      if (!node || idx === nextIdx || idx === prevIdx) return;
      gsap.killTweensOf(node);
      gsap.set(node, {
        opacity: 0,
        zIndex: 0,
        visibility: "hidden",
        clipPath: "inset(0% 0% 0% 0%)",
        x: 0,
        y: 0,
        scale: 1,
      });
    });

    gsap.killTweensOf([incoming, outgoing]);

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      gsap.set(outgoing, { opacity: 0, zIndex: 0, visibility: "hidden" });
      gsap.set(incoming, {
        opacity: 1,
        zIndex: 2,
        visibility: "visible",
        clipPath: "inset(0% 0% 0% 0%)",
        x: 0,
        y: 0,
        scale: 1,
      });
      return;
    }

    const slideConfig = HERO_PORTRAITS[nextIdx];
    gsap.set(outgoing, {
      zIndex: 1,
      opacity: 1,
      visibility: "visible",
      clipPath: "inset(0% 0% 0% 0%)",
      x: 0,
      y: 0,
      scale: 1,
    });
    gsap.set(incoming, {
      zIndex: 2,
      visibility: "visible",
    });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(outgoing, {
          opacity: 0,
          zIndex: 0,
          visibility: "hidden",
          clipPath: "inset(0% 0% 0% 0%)",
          x: 0,
          y: 0,
          scale: 1,
        });
        gsap.set(incoming, {
          zIndex: 2,
          opacity: 1,
          visibility: "visible",
          clipPath: "inset(0% 0% 0% 0%)",
          x: 0,
          y: 0,
          scale: 1,
        });
        transitionTlRef.current = null;
      },
    });

    tl.fromTo(incoming, slideConfig.fromVars, {
      clipPath: "inset(0% 0% 0% 0%)",
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1,
      duration: 0.9,
      ease: slideConfig.ease,
    }).to(
      outgoing,
      {
        scale: 0.98,
        duration: 0.9,
        ease: "power2.out",
      },
      0
    );

    transitionTlRef.current = tl;
  }, []);

  // Consistent sequential auto-advance that resets cleanly after manual selection
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timeout = window.setTimeout(() => {
      const next = (currentIdxRef.current + 1) % HERO_PORTRAITS.length;
      transitionToSlide(next);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearTimeout(timeout);
  }, [activeSlide, transitionToSlide]);

  return (
    <section
      ref={sectionRef}
      aria-label="Triza’s Beauty Salon Introduction"
      className="relative overflow-hidden bg-[#F9F6F0] pt-5 pb-14 lg:pt-7 lg:pb-20"
    >
      {/* Subtle architectural nude backdrop block */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute top-0 right-0 w-[44%] h-full bg-[#E7D8CB]/20"
      />

      <div className="editorial-container relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Editorial Typography */}
          <div className="lg:col-span-7 space-y-7 pt-1 lg:pt-4 lg:pr-8">
            <div className="hero-stagger flex items-center gap-4">
              <span className="inline-block w-10 h-px bg-[#C9974D]" aria-hidden="true" />
              <p className="editorial-eyebrow text-[#49260F]">
                Your Beauty Destination in Jersey City
              </p>
            </div>

            <h1
              className="hero-stagger font-serif font-normal text-[#49260F] tracking-[-0.02em] leading-[0.98]"
              style={{ fontSize: "var(--text-hero)" }}
            >
              Beauty, <span className="italic font-normal">Refined.</span>
              <br />
              Confidence, <span className="italic font-normal text-[#C9974D]">Redefined.</span>
            </h1>

            <p className="hero-stagger text-base sm:text-lg text-[#24201D]/85 max-w-xl leading-relaxed">
              Discover thoughtfully personalized hair, skin, nail, and beauty services at Triza’s
              Beauty Salon. A little time for yourself, a look that feels uniquely you.
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
              <BookingCTA label="Book an Appointment" variant="primary" />
              <Link
                href="/services"
                className="group inline-flex items-center gap-2 border border-[#49260F]/35 px-7 py-4 text-sm uppercase tracking-[0.12em] font-medium text-[#49260F] hover:border-[#49260F] hover:bg-[#FFFFFF] transition-all duration-300"
              >
                <span>Explore Our Services</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Right Asymmetrical Alternating Portraits (6 Editorial Slides) */}
          <div className="lg:col-span-5 relative">
            <div className="w-full max-w-[520px] mx-auto lg:ml-auto bg-[#F9F6F0]/90 border border-[#DFD5CA]/80 p-3 sm:p-4">
              <div
                ref={imageWrapRef}
                className="relative aspect-[3/4] w-full overflow-hidden bg-[#F9F6F0] border border-[#DFD5CA]/80"
              >
                <div ref={portraitRef} className="absolute inset-0 scale-105">
                  {HERO_PORTRAITS.map((portrait, idx) => (
                    <div
                      key={portrait.id}
                      ref={(node) => {
                        slideRefs.current[idx] = node;
                      }}
                      className={`absolute inset-0 will-change-transform ${
                        idx === 0 ? "opacity-100 z-[2]" : "opacity-0 z-0 invisible"
                      }`}
                    >
                      {loadedSlides.has(idx) && (
                        <Image
                          src={portrait.src}
                          alt={portrait.alt}
                          fill
                          priority={idx === 0}
                          fetchPriority={idx === 0 ? "high" : "auto"}
                          sizes="(max-width: 1024px) 100vw, 42vw"
                          className="object-cover object-center"
                        />
                      )}
                    </div>
                  ))}
                </div>
                {/* Fine champagne gold inner corner accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 z-10 border border-[#C9974D]/35"
                />
              </div>

              {/* Subtle editorial caption tag + 6-dot slide indicator */}
              <div className="hero-stagger pt-3.5 px-1 flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[#49260F]/80">
                <span>Journal Square · 3000 Kennedy Blvd</span>
                <div className="flex items-center gap-2.5">
                  <span className="text-[#9E6F2D] font-medium">
                    {HERO_PORTRAITS[activeSlide].tag}
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label="Portrait slides">
                    {HERO_PORTRAITS.map((portrait, idx) => (
                      <button
                        key={portrait.id}
                        type="button"
                        aria-label={`Show ${portrait.tag}`}
                        aria-pressed={idx === activeSlide}
                        onClick={() => transitionToSlide(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === activeSlide ? "w-4 bg-[#49260F]" : "w-1.5 bg-[#C9974D]/45"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
