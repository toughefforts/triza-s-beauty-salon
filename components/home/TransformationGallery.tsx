"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { GALLERY_ITEMS } from "@/content/gallery";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { trackEvent } from "@/lib/analytics";

gsap.registerPlugin(ScrollTrigger);

const FILTERS = [
  { id: "all", label: "All Looks" },
  { id: "hair-care", label: "Hair" },
  { id: "eyebrows-eyelashes", label: "Brows & Lashes" },
  { id: "facials-skin-care", label: "Skin Care" },
  { id: "nail-care", label: "Nails" },
  { id: "makeup-styling", label: "Makeup" },
];

export function TransformationGallery() {
  const [activeFilter, setActiveFilter] = useState("all");
  const sectionRef = useRef<HTMLElement | null>(null);

  const filtered =
    activeFilter === "all"
      ? GALLERY_ITEMS.slice(0, 4)
      : GALLERY_ITEMS.filter((item) => item.category === activeFilter);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".gallery-figure", {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".gallery-grid",
          start: "top 86%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [activeFilter]);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#FFFFFF] border-y border-[#DFD5CA]">
      <div className="editorial-container">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="space-y-3 max-w-xl">
            <p className="editorial-eyebrow text-[#C9974D]">Editorial Lookbook</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              The Beauty of <span className="italic">Being You</span>
            </AnimatedHeading>
            <p className="text-sm sm:text-base text-[#75675E] leading-relaxed">
              Explore styling inspiration across glossy hair, softly structured brows, luminous skin,
              and sheer nail finishes.
            </p>
          </div>

          <Link
            href="/gallery"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D] hover:border-[#C9974D] transition-colors self-start lg:self-auto"
          >
            <span>Explore Our Gallery</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter gallery by beauty category"
          className="flex flex-wrap gap-2.5 mb-10"
        >
          {FILTERS.map((filter) => {
            const active = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveFilter(filter.id);
                  trackEvent("gallery_interaction", { filter: filter.id });
                }}
                className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition-all duration-200 cursor-pointer border ${
                  active
                    ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                    : "bg-[#F9F6F0] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* Asymmetrical Editorial Grid */}
        <div className="gallery-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {filtered.map((item, idx) => (
            <figure
              key={item.id}
              className={`gallery-figure group space-y-3 ${idx % 2 === 1 ? "lg:mt-8" : ""}`}
            >
              <EditorialImage
                src={item.image}
                alt={item.imageAlt}
                aspectClass="aspect-[3/4]"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                imgClassName="group-hover:scale-[1.03]"
              />
              <figcaption className="pt-1 space-y-1">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">
                  {item.categoryLabel}
                </p>
                <p className="font-serif text-xl text-[#49260F]">{item.title}</p>
                <p className="text-xs text-[#75675E] leading-relaxed">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
