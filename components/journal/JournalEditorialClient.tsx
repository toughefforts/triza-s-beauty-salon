"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { JournalArticle } from "@/types/salon";
import { EditorialImage } from "@/components/ui/EditorialImage";

gsap.registerPlugin(ScrollTrigger);

interface JournalEditorialClientProps {
  articles: JournalArticle[];
}

const SALON_CHAIR_TIPS = [
  {
    tag: "Hair Care",
    tip: "Finish your shower with a brief cool rinse to help seal the hair cuticle and lock in salon gloss.",
  },
  {
    tag: "Brows",
    tip: "Pause exfoliating acids and retinoids 48 hours before eyebrow threading to keep delicate skin calm.",
  },
  {
    tag: "Skin Care",
    tip: "Keep your post-facial evening routine simple—hydrating cleanser, moisturizer, and broad-spectrum SPF the next morning.",
  },
  {
    tag: "Nail Care",
    tip: "A single drop of cuticle oil before bed keeps natural nails flexible and extends manicure wear.",
  },
];

export function JournalEditorialClient({ articles }: JournalEditorialClientProps) {
  const categories = useMemo(
    () => ["All Stories", ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );

  const [selectedCategory, setSelectedCategory] = useState("All Stories");
  const gridRef = useRef<HTMLDivElement | null>(null);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === "All Stories") return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".journal-spread-card", {
        y: 22,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }, el);

    return () => ctx.revert();
  }, [selectedCategory]);

  const featured = articles[0];
  const trending = articles.slice(0, 4);

  return (
    <div className="space-y-20">
      {/* Magazine Cover Story Spread */}
      {featured && (
        <section aria-label="Cover Story" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 relative">
            <Link href={`/journal/${featured.slug}`} className="block group">
              <EditorialImage
                src={featured.image}
                alt={featured.imageAlt}
                priority
                aspectClass="aspect-[4/3]"
                sizes="(max-width: 1024px) 100vw, 56vw"
                imgClassName="group-hover:scale-[1.03]"
                parallax
              />
            </Link>
          </div>

          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-5 lg:-ml-16 relative z-10 shadow-[0_20px_50px_rgba(73,38,15,0.06)]">
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#75675E]">
              <span className="text-[#C9974D] font-medium">Cover Story</span>
              <span>·</span>
              <span>{featured.category}</span>
              <span>·</span>
              <span>{featured.readTime}</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] text-[#49260F] leading-[1.08]">
              <Link href={`/journal/${featured.slug}`} className="hover:italic">
                {featured.title}
              </Link>
            </h2>

            <div className="gold-hairline w-20" aria-hidden="true" />

            <p className="text-sm sm:text-base text-[#75675E] leading-relaxed">
              {featured.excerpt}
            </p>

            <div className="pt-2 flex items-center justify-between gap-4">
              <Link
                href={`/journal/${featured.slug}`}
                className="group inline-flex items-center gap-2 bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] px-6 py-3.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                <span>Read Cover Story</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
              <span className="text-xs text-[#75675E]">{featured.publishedAt}</span>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Category Filter Bar */}
      <div className="space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#DFD5CA]">
          <p className="editorial-eyebrow text-[#49260F]">Browse by Editorial Desk</p>
          <div role="tablist" aria-label="Filter journal stories" className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                      : "bg-[#FFFFFF] text-[#49260F] border-[#DFD5CA] hover:border-[#49260F]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetrical Magazine Spread Grid */}
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {filteredArticles.map((article, idx) => {
            const isWideLead = idx % 3 === 0;
            return (
              <article
                key={article.slug}
                className={`journal-spread-card group bg-[#FFFFFF] border border-[#DFD5CA] p-6 flex flex-col justify-between ${
                  isWideLead
                    ? "md:col-span-12 lg:col-span-7"
                    : idx % 3 === 1
                    ? "md:col-span-6 lg:col-span-5"
                    : "md:col-span-6 lg:col-span-6"
                }`}
              >
                <div className={isWideLead ? "grid grid-cols-1 sm:grid-cols-12 gap-6 items-center" : "space-y-5"}>
                  <div className={isWideLead ? "sm:col-span-6" : ""}>
                    <Link href={`/journal/${article.slug}`} className="block">
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt}
                        aspectClass={isWideLead ? "aspect-[4/5]" : "aspect-[16/11]"}
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    </Link>
                  </div>

                  <div className={`${isWideLead ? "sm:col-span-6" : ""} space-y-3`}>
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#75675E]">
                      <span className="text-[#C9974D]">
                        0{idx + 1} · {article.category}
                      </span>
                      <span>{article.readTime}</span>
                    </div>

                    <h3 className="font-serif text-2xl sm:text-3xl text-[#49260F] leading-snug group-hover:italic">
                      <Link href={`/journal/${article.slug}`}>{article.title}</Link>
                    </h3>

                    <p className="text-sm text-[#75675E] leading-relaxed">{article.excerpt}</p>

                    <div className="pt-2">
                      <Link
                        href={`/journal/${article.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D] font-medium"
                      >
                        <span>Read Story</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Trending Stories & Quick Salon Beauty Tips */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-6">
          <div className="space-y-1">
            <p className="editorial-eyebrow text-[#C9974D]">Most-Read Guides</p>
            <h2 className="font-serif text-3xl text-[#49260F]">Trending in The Edit</h2>
          </div>

          <div className="divide-y divide-[#DFD5CA]">
            {trending.map((item, idx) => (
              <Link
                key={item.slug}
                href={`/journal/${item.slug}`}
                className="group py-4 flex items-baseline justify-between gap-4 hover:pl-2 transition-all"
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-serif italic text-xl text-[#C9974D]">0{idx + 1}</span>
                  <div>
                    <p className="font-serif text-xl text-[#49260F] group-hover:italic">
                      {item.title}
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#75675E] mt-0.5">
                      {item.category} · {item.readTime}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#49260F] shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#49260F] text-[#F9F6F0] p-8 space-y-6">
          <div className="space-y-1">
            <p className="editorial-eyebrow text-[#C9974D] flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salon Chair Notes</span>
            </p>
            <h2 className="font-serif text-3xl text-[#F9F6F0]">Quick Beauty Tips</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SALON_CHAIR_TIPS.map((item) => (
              <div
                key={item.tag}
                className="border border-[#F9F6F0]/20 bg-[#F9F6F0]/5 p-5 space-y-2"
              >
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">{item.tag}</p>
                <p className="text-xs sm:text-sm text-[#F9F6F0]/85 leading-relaxed">{item.tip}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
