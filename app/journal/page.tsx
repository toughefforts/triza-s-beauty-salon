import type { Metadata } from "next";
import Link from "next/link";
import { JOURNAL_ARTICLES } from "@/content/journal";
import { SERVICE_CATEGORIES } from "@/content/services";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { JournalEditorialClient } from "@/components/journal/JournalEditorialClient";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "The Beauty Edit | Hair, Brow, Skin & Nail Care Journal",
  description:
    "Luxury editorial beauty guides from Triza’s Beauty Salon in Jersey City—hair maintenance, eyebrow threading prep, facial readiness, and manicure aftercare.",
  path: "/journal",
});

export default function JournalPage() {
  return (
    <>
      <section className="py-14 lg:py-22 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-12">
          {/* Magazine Masthead */}
          <header className="border-b border-[#49260F]/20 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="editorial-eyebrow text-[#C9974D]">
                Triza’s Editorial Journal · Jersey City Edition
              </p>
              <AnimatedHeading
                as="h1"
                className="font-serif font-normal text-[#49260F] leading-[0.98]"
                style={{ fontSize: "var(--text-hero)" }}
              >
                The Beauty <span className="italic">Edit</span>
              </AnimatedHeading>
            </div>
            <p className="text-sm sm:text-base text-[#75675E] max-w-md leading-relaxed">
              Thoughtful preparation guides, seasonal care rituals, and practical aftercare written
              by our Jersey City beauty team.
            </p>
          </header>

          <JournalEditorialClient articles={JOURNAL_ARTICLES} />
        </div>
      </section>

      {/* Explore Services Behind These Guides */}
      <section className="py-16 lg:py-20 bg-[#FFFFFF]">
        <div className="editorial-container space-y-8">
          <div className="space-y-2">
            <p className="editorial-eyebrow text-[#C9974D]">From Editorial to Chair</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
              Explore Services Behind These Guides
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {SERVICE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/services/${cat.slug}`}
                className="bg-[#F9F6F0] border border-[#DFD5CA] p-4 hover:border-[#49260F] transition-colors space-y-1.5"
              >
                <p className="text-[11px] tracking-[0.16em] text-[#C9974D]">{cat.index}</p>
                <p className="font-serif text-lg text-[#49260F]">{cat.shortTitle}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
