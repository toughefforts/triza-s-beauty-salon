"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    number: "01",
    title: "Discover",
    description:
      "Explore the hair, brow, skin, nail, and grooming treatments that suit your daily rhythm or upcoming celebration.",
  },
  {
    number: "02",
    title: "Personalize",
    description:
      "Discuss your hair texture, skin comfort, and styling preferences with our Jersey City salon team before we begin.",
  },
  {
    number: "03",
    title: "Enjoy",
    description:
      "Take a quiet hour for yourself—leave refreshed, polished, and confident in a look that feels naturally yours.",
  },
];

export function TrizaExperience() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".experience-step", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".experience-steps",
          start: "top 85%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#E7D8CB]/35">
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="editorial-eyebrow text-[#C9974D]">The Triza’s Experience</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.05]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              More Than Beauty. <span className="italic">A Moment for Yourself.</span>
            </AnimatedHeading>
            <p className="text-base text-[#24201D]/85 leading-relaxed max-w-xl">
              From everyday maintenance to milestone evenings, we focus on personal attention,
              thoughtfully selected beauty services, and a calm, welcoming atmosphere for both women
              and men.
            </p>

            <div className="experience-steps pt-4 space-y-6 border-t border-[#DFD5CA]">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="experience-step grid grid-cols-12 gap-4 items-baseline"
                >
                  <span className="col-span-2 font-serif italic text-2xl text-[#C9974D]">
                    {step.number}.
                  </span>
                  <div className="col-span-10 space-y-1">
                    <h3 className="font-serif text-2xl text-[#49260F]">{step.title}</h3>
                    <p className="text-sm text-[#75675E] leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-7">
              <EditorialImage
                src="/images/services/skincare/luxury-facial-skin-care.webp"
                alt="Calm facial skincare ritual in warm lighting"
                aspectClass="aspect-[3/4]"
                sizes="(max-width: 1024px) 60vw, 28vw"
                parallax
              />
            </div>
            <div className="col-span-5 mb-8">
              <EditorialImage
                src="/images/services/nails/manicure-pedicure-jersey-city.webp"
                alt="Refined sheer nude manicure detail"
                aspectClass="aspect-[3/4]"
                sizes="(max-width: 1024px) 40vw, 20vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
