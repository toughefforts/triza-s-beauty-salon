"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/content/services";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { BookingCTA } from "@/components/ui/BookingCTA";

export function ServiceDirectoryClient() {
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICE_CATEGORIES.filter((cat) =>
      selectedSlug === "all" ? true : cat.slug === selectedSlug
    )
      .map((cat) => {
        if (!q) return cat;
        const matchingTreatments = cat.treatments.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.shortDescription.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        );
        return { ...cat, treatments: matchingTreatments };
      })
      .filter((cat) => cat.treatments.length > 0);
  }, [selectedSlug, query]);

  return (
    <div className="space-y-12">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-8 border-b border-[#DFD5CA]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedSlug("all")}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
              selectedSlug === "all"
                ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                : "bg-[#FFFFFF] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
            }`}
          >
            All Categories
          </button>
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedSlug(cat.slug)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                selectedSlug === cat.slug
                  ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                  : "bg-[#FFFFFF] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
              }`}
            >
              {cat.shortTitle}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="h-4 w-4 text-[#75675E] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search treatments..."
            aria-label="Search salon treatments"
            className="w-full bg-[#FFFFFF] border border-[#DFD5CA] pl-10 pr-4 py-2.5 text-sm text-[#24201D] placeholder:text-[#75675E] focus:border-[#49260F] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Sections */}
      {filteredCategories.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-10 text-center space-y-3">
          <p className="font-serif text-2xl text-[#49260F]">No matching treatments found.</p>
          <p className="text-sm text-[#75675E]">
            Try clearing your search or contact our Jersey City salon for custom requests.
          </p>
        </div>
      ) : (
        <div className="space-y-16">
          {filteredCategories.map((category) => (
            <section
              key={category.slug}
              aria-labelledby={`cat-${category.slug}`}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-14 border-b border-[#DFD5CA]"
            >
              <div className="lg:col-span-4 space-y-5">
                <EditorialImage
                  src={category.image}
                  alt={category.imageAlt}
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 1024px) 100vw, 30vw"
                />
                <div className="space-y-2">
                  <p className="editorial-eyebrow text-[#C9974D]">
                    {category.index} · {category.eyebrow}
                  </p>
                  <h2
                    id={`cat-${category.slug}`}
                    className="font-serif text-3xl text-[#49260F]"
                  >
                    {category.title}
                  </h2>
                  <p className="text-sm text-[#75675E] leading-relaxed">{category.summary}</p>
                  <Link
                    href={`/services/${category.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium pt-2 hover:text-[#C9974D]"
                  >
                    <span>Read Full {category.shortTitle} Guide</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <div className="divide-y divide-[#DFD5CA] border-y border-[#DFD5CA] bg-[#FFFFFF]">
                  {category.treatments.map((treatment) => (
                    <div
                      key={treatment.id}
                      className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-xl">
                        <h3 className="font-serif text-2xl text-[#49260F]">{treatment.name}</h3>
                        <p className="text-sm text-[#75675E] leading-relaxed">
                          {treatment.shortDescription}
                        </p>
                        {treatment.consultationNote && (
                          <p className="text-xs text-[#75675E]/80 italic">
                            {treatment.consultationNote}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        <span className="text-xs uppercase tracking-[0.12em] text-[#C9974D] font-medium">
                          {treatment.priceLabel}
                        </span>
                        <BookingCTA
                          label="Book"
                          href={`/book?category=${category.slug}&treatment=${encodeURIComponent(
                            treatment.name
                          )}`}
                          variant="outline"
                          className="px-4 py-2 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
