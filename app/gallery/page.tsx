import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "Beauty Lookbook & Gallery | Triza’s Beauty Salon",
  description:
    "Explore editorial hair, eyebrow, skincare, nail, and occasion makeup inspiration from Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-4">
              <p className="editorial-eyebrow text-[#C9974D]">Editorial Lookbook</p>
              <AnimatedHeading
                as="h1"
                className="font-serif font-normal text-[#49260F] leading-[1.03]"
                style={{ fontSize: "var(--text-hero)" }}
              >
                The Beauty of <span className="italic">Being You</span>
              </AnimatedHeading>
              <p className="text-base text-[#75675E] leading-relaxed max-w-2xl">
                A curated visual lookbook reflecting our aesthetic across luminous hair styling,
                cleanly framed brows, calm skin rituals, sheer nail finishes, and soft-glam occasion
                makeup.
              </p>
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#DFD5CA] p-5 flex items-start gap-3">
              <Info className="h-4 w-4 text-[#C9974D] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[#75675E] leading-relaxed">
                <strong className="text-[#49260F] font-medium">Editorial Inspiration Note:</strong>{" "}
                The looks below represent our styling direction and aesthetic standards. Consented
                client transformation photographs are added only with direct guest permission.
              </p>
            </div>
          </div>

          <GalleryClient />
        </div>
      </section>

      {/* Signature Aesthetics Spotlight */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF]">
        <div className="editorial-container space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="editorial-eyebrow text-[#C9974D]">Craft &amp; Finish</p>
            <AnimatedHeading
              as="h2"
              className="font-serif font-normal text-[#49260F] leading-[1.06]"
              style={{ fontSize: "var(--text-h2)" }}
            >
              Signature <span className="italic">Finishes</span>
            </AnimatedHeading>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="bg-[#F9F6F0] border border-[#DFD5CA] p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5">
                <EditorialImage
                  src="/images/discovery/discovery-hair-1.webp"
                  alt="Salon hairstylist finishing a glossy blowout"
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 640px) 100vw, 22vw"
                />
              </div>
              <div className="sm:col-span-7 space-y-3">
                <p className="editorial-eyebrow text-[#C9974D]">Hair &amp; Brows</p>
                <h3 className="font-serif text-3xl text-[#49260F]">Effortless Structure</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">
                  Balanced layers and softly sculpted brows frame your face naturally, keeping daily
                  maintenance light and intuitive.
                </p>
                <Link
                  href="/services/hair-care"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium hover:text-[#C9974D]"
                >
                  <span>Explore Hair Care</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="bg-[#F9F6F0] border border-[#DFD5CA] p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5">
                <EditorialImage
                  src="/images/signature/signature-classic-manicure.webp"
                  alt="Sheer rose-nude almond manicure on warm linen"
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 640px) 100vw, 22vw"
                />
              </div>
              <div className="sm:col-span-7 space-y-3">
                <p className="editorial-eyebrow text-[#C9974D]">Skin &amp; Nails</p>
                <h3 className="font-serif text-3xl text-[#49260F]">Understated Polish</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">
                  Hydrated, calm skin paired with clean cuticles and sheer nude manicures creates a
                  timeless finish for workdays and celebrations alike.
                </p>
                <Link
                  href="/services/nail-care"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium hover:text-[#C9974D]"
                >
                  <span>Explore Nail Care</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
