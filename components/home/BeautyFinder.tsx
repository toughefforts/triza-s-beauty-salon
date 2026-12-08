"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { getServiceBySlug } from "@/content/services";
import { ServiceSlug } from "@/types/salon";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { BookingCTA } from "@/components/ui/BookingCTA";

gsap.registerPlugin(ScrollTrigger);

interface RitualGoal {
  id: string;
  label: string;
  subtitle: string;
  slug: ServiceSlug;
  recommendationNote: string;
  image: string;
  imageAlt: string;
}

const RITUAL_GOALS: RitualGoal[] = [
  {
    id: "hairstyle",
    label: "A fresh hairstyle",
    subtitle: "Haircuts, blowouts, coloring & restorative care",
    slug: "hair-care",
    recommendationNote:
      "Start with a tailored consultation for a layered cut, blowout, or gloss treatment matched to your texture.",
    image: "/images/rituals/ritual-fresh-hairstyle.webp",
    imageAlt: "Freshly styled glossy hair look for your hair care ritual",
  },
  {
    id: "brows",
    label: "Beautifully shaped brows",
    subtitle: "Precision threading, shaping, tinting & lashes",
    slug: "eyebrows-eyelashes",
    recommendationNote:
      "Eyebrow threading or custom shaping cleanly frames your natural arch without heat or harsh waxes.",
    image: "/images/rituals/ritual-shaped-brows.webp",
    imageAlt: "Naturally shaped eyebrows and soft eye framing",
  },
  {
    id: "facial",
    label: "A refreshing facial",
    subtitle: "Personalized facials & calm skin care",
    slug: "facials-skin-care",
    recommendationNote:
      "Our Personalized Signature Facial focuses on gentle cleansing, hydration, and relaxation.",
    image: "/images/rituals/ritual-refreshing-facial.webp",
    imageAlt: "Relaxing spa facial treatment ritual",
  },
  {
    id: "nails",
    label: "Perfectly finished nails",
    subtitle: "Manicures, pedicures, gel & extensions",
    slug: "nail-care",
    recommendationNote:
      "Choose a classic manicure, spa pedicure, or long-wearing gel finish for clean, polished hands and feet.",
    image: "/images/rituals/ritual-finished-nails.webp",
    imageAlt: "Clean, polished manicure and nail care detail",
  },
  {
    id: "smooth",
    label: "Smooth skin",
    subtitle: "Facial & body waxing services",
    slug: "waxing-body-care",
    recommendationNote:
      "Targeted facial and body waxing performed with gentle technique and soothing post-care.",
    image: "/images/rituals/ritual-smooth-skin.webp",
    imageAlt: "Calm spa body care and smooth skin ritual",
  },
  {
    id: "occasion",
    label: "A special-occasion look",
    subtitle: "Soft-glam makeup & event hair styling",
    slug: "makeup-styling",
    recommendationNote:
      "Coordinated occasion makeup and event hair styling designed to look luminous in person and in photographs.",
    image: "/images/rituals/ritual-occasion-look.webp",
    imageAlt: "Editorial special-occasion hair and makeup styling",
  },
];

export function BeautyFinder() {
  const [selectedGoal, setSelectedGoal] = useState<RitualGoal>(RITUAL_GOALS[0]);
  const category = getServiceBySlug(selectedGoal.slug);
  const sectionRef = useRef<HTMLElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".ritual-pill", {
        y: 14,
        opacity: 0,
        duration: 0.5,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".ritual-pills",
          start: "top 86%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const card = resultRef.current;
    if (!card) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.fromTo(
      card,
      { y: 8, opacity: 0.7 },
      { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", clearProps: "transform,opacity" }
    );

    if (imageRef.current) {
      gsap.fromTo(
        imageRef.current,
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
    }
  }, [selectedGoal.id]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="beauty-finder-heading"
      className="py-20 lg:py-28 bg-[#FFFFFF] border-y border-[#DFD5CA]"
    >
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Personalized For You</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Find Your <span className="italic">Beauty Ritual</span>
            </AnimatedHeading>
            <p className="text-sm sm:text-base text-[#75675E] leading-relaxed">
              Select what you are looking for today to preview matching salon treatments—no email or
              sign-up required.
            </p>

            {category && (
              <div className="pt-4 space-y-2.5">
                <div
                  ref={imageRef}
                  className="relative aspect-[4/5] w-full max-w-md overflow-hidden bg-[#E7D8CB]/40 border border-[#DFD5CA]"
                >
                  <Image
                    key={selectedGoal.id}
                    src={selectedGoal.image}
                    alt={selectedGoal.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 36vw"
                    className="object-cover object-center"
                  />
                </div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">
                  {category.index} · {category.title}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-8">
            {/* Goal Selector Pills */}
            <div
              className="ritual-pills grid grid-cols-1 sm:grid-cols-2 gap-3"
              role="radiogroup"
              aria-label="Beauty goals"
            >
              {RITUAL_GOALS.map((goal) => {
                const isActive = goal.id === selectedGoal.id;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => setSelectedGoal(goal)}
                    className={`ritual-pill text-left p-4 border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${
                      isActive
                        ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                        : "bg-[#F9F6F0] text-[#24201D] border-[#DFD5CA] hover:border-[#49260F]"
                    }`}
                  >
                    <p className="font-serif text-xl leading-snug">{goal.label}</p>
                    <p
                      className={`text-xs mt-1 ${
                        isActive ? "text-[#F9F6F0]/75" : "text-[#75675E]"
                      }`}
                    >
                      {goal.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Instant Tailored Result Card */}
            {category && (
              <div
                ref={resultRef}
                className="bg-[#F9F6F0] border border-[#DFD5CA] p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C9974D]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Suggested Category · {category.title}</span>
                </div>

                <p className="text-sm sm:text-base text-[#24201D] leading-relaxed">
                  {selectedGoal.recommendationNote}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {category.treatments.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      className="bg-[#FFFFFF] border border-[#DFD5CA] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-[#49260F]">{t.name}</span>
                      <span className="text-[11px] text-[#75675E] shrink-0">{t.priceLabel}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <BookingCTA
                    label={`Book ${category.shortTitle}`}
                    categorySlug={category.slug}
                    variant="primary"
                    className="px-6 py-3.5 text-xs"
                  />
                  <Link
                    href={`/services/${category.slug}`}
                    className="group inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D]"
                  >
                    <span>Explore {category.title}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                <p className="text-[11px] text-[#75675E]">
                  Salon service suggestions are for cosmetic personal care planning only and do not
                  constitute medical or dermatological advice.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
