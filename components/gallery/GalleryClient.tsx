"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GALLERY_ITEMS } from "@/content/gallery";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { trackEvent } from "@/lib/analytics";

const GALLERY_FILTERS = [
  { id: "all", label: "All Looks" },
  { id: "hair-care", label: "Hair Care" },
  { id: "eyebrows-eyelashes", label: "Brows & Lashes" },
  { id: "facials-skin-care", label: "Facials & Skin" },
  { id: "nail-care", label: "Nail Care" },
  { id: "waxing-body-care", label: "Waxing & Body" },
  { id: "makeup-styling", label: "Makeup" },
  { id: "salon", label: "Salon Atmosphere" },
];

export function GalleryClient() {
  const [activeFilter, setActiveFilter] = useState("all");

  const items =
    activeFilter === "all"
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === activeFilter);

  return (
    <div className="space-y-10">
      <div
        role="tablist"
        aria-label="Filter lookbook by category"
        className="flex flex-wrap gap-2.5 pb-6 border-b border-[#DFD5CA]"
      >
        {GALLERY_FILTERS.map((filter) => {
          const active = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveFilter(filter.id);
                trackEvent("gallery_interaction", { filter: filter.id, page: "gallery" });
              }}
              className={`px-4 py-2.5 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                active
                  ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                  : "bg-[#FFFFFF] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {items.map((item) => {
          const bookHref =
            item.category === "salon" ? "/book" : `/book?category=${item.category}`;
          return (
            <figure
              key={item.id}
              className="group bg-[#FFFFFF] border border-[#DFD5CA] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <EditorialImage
                  src={item.image}
                  alt={item.imageAlt}
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  imgClassName="group-hover:scale-[1.03]"
                />
                <figcaption className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">
                    {item.categoryLabel}
                  </p>
                  <h2 className="font-serif text-2xl text-[#49260F]">{item.title}</h2>
                  <p className="text-xs text-[#75675E] leading-relaxed">{item.caption}</p>
                </figcaption>
              </div>

              <div className="pt-3 border-t border-[#DFD5CA]/70 flex items-center justify-between">
                <Link
                  href={bookHref}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D] font-medium"
                >
                  <span>Book This Style</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
