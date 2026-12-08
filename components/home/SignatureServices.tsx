"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/content/services";
import { ServiceSlug } from "@/types/salon";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";

gsap.registerPlugin(ScrollTrigger);

const SIGNATURE_IMAGES: Record<ServiceSlug, { src: string; alt: string }> = {
  "hair-care": {
    src: "/images/signature/signature-womens-haircut.webp",
    alt: "Women's layered haircut and voluminous blowout styling at Triza's Beauty Salon",
  },
  "eyebrows-eyelashes": {
    src: "/images/signature/signature-eyebrow-threading.webp",
    alt: "Precision eyebrow threading and natural arch shaping",
  },
  "facials-skin-care": {
    src: "/images/signature/signature-personalized-facial.webp",
    alt: "Calm personalized facial and skin care ritual",
  },
  "nail-care": {
    src: "/images/signature/signature-classic-manicure.webp",
    alt: "Classic sheer nude manicure on warm cream linen",
  },
  "waxing-body-care": {
    src: "/images/signature/signature-facial-waxing.webp",
    alt: "Gentle facial waxing and soothing body care treatment",
  },
  "makeup-styling": {
    src: "/images/signature/signature-occasion-makeup.webp",
    alt: "Soft-glam occasion makeup editorial portrait",
  },
};

export function SignatureServices() {
  const sectionRef = useRef<HTMLElement | null>(null);

  const featuredTreatments = SERVICE_CATEGORIES.flatMap((category) =>
    category.treatments
      .filter((t) => t.featured)
      .slice(0, 1)
      .map((t) => ({
        ...t,
        categoryTitle: category.title,
        categorySlug: category.slug,
        cardImage: SIGNATURE_IMAGES[category.slug],
      }))
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".signature-card", {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".signature-grid",
          start: "top 85%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#F9F6F0]">
      <div className="editorial-container">
        <div className="max-w-2xl space-y-3 mb-14">
          <p className="editorial-eyebrow text-[#C9974D]">Curated Treatment Menu</p>
          <AnimatedHeading
            as="h2"
            className="font-serif font-normal text-[#49260F] leading-[1.06]"
            style={{ fontSize: "var(--text-h2)" }}
          >
            Signature Beauty <span className="italic">Services</span>
          </AnimatedHeading>
          <p className="text-sm sm:text-base text-[#75675E] leading-relaxed">
            Every treatment is tailored during your consultation. For exact pricing based on hair
            length, skin needs, or custom requests, please contact our Jersey City salon.
          </p>
        </div>

        <div className="signature-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#DFD5CA] border border-[#DFD5CA]">
          {featuredTreatments.map((item) => (
            <article
              key={item.id}
              className="signature-card group bg-[#FFFFFF] p-6 sm:p-7 flex flex-col justify-between gap-6 hover:bg-[#F9F6F0]/80 transition-all duration-300"
            >
              <div className="space-y-5">
                <EditorialImage
                  src={item.cardImage.src}
                  alt={item.cardImage.alt}
                  aspectClass="aspect-[4/3]"
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  imgClassName="group-hover:scale-[1.03]"
                />
                <div className="space-y-2.5">
                  <p className="editorial-eyebrow text-[#C9974D]">{item.categoryTitle}</p>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#49260F] leading-snug transition-transform duration-300 group-hover:translate-x-0.5">
                    {item.name}
                  </h3>
                  <p className="text-sm text-[#75675E] leading-relaxed">{item.shortDescription}</p>
                  {item.consultationNote && (
                    <p className="text-xs text-[#75675E]/80 italic pt-0.5">
                      {item.consultationNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[#DFD5CA]/70 flex items-center justify-between gap-4">
                <span className="text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium">
                  {item.priceLabel}
                </span>
                <Link
                  href={`/book?category=${item.categorySlug}&treatment=${encodeURIComponent(item.name)}`}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D] transition-colors font-medium"
                >
                  <span>Book This Service</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
