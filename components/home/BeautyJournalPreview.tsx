"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { JOURNAL_ARTICLES } from "@/content/journal";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";

gsap.registerPlugin(ScrollTrigger);

export function BeautyJournalPreview() {
  const featured = JOURNAL_ARTICLES.slice(0, 3);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".journal-card", {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".journal-grid",
          start: "top 86%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 lg:py-28 bg-[#FFFFFF] border-y border-[#DFD5CA]">
      <div className="editorial-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">Editorial Notes &amp; Care Guides</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              The Beauty <span className="italic">Edit</span>
            </AnimatedHeading>
          </div>
          <Link
            href="/journal"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D] hover:border-[#C9974D] transition-colors self-start md:self-auto"
          >
            <span>Read All Articles</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="journal-grid grid grid-cols-1 md:grid-cols-3 gap-8">
          {featured.map((article) => (
            <article key={article.slug} className="journal-card group flex flex-col justify-between">
              <div>
                <Link href={`/journal/${article.slug}`} className="block">
                  <EditorialImage
                    src={article.image}
                    alt={article.imageAlt}
                    aspectClass="aspect-[4/5]"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    imgClassName="group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="pt-5 space-y-2.5">
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#75675E]">
                    <span className="text-[#C9974D]">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="font-serif text-2xl text-[#49260F] leading-snug group-hover:italic">
                    <Link href={`/journal/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <p className="text-sm text-[#75675E] leading-relaxed">{article.excerpt}</p>
                </div>
              </div>

              <div className="pt-4">
                <Link
                  href={`/journal/${article.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D] transition-colors font-medium"
                >
                  <span>Read Article</span>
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
