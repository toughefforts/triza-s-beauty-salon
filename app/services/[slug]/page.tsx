import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import {
  SERVICE_CATEGORIES,
  getRelatedServices,
  getServiceBySlug,
} from "@/content/services";
import { buildMetadata } from "@/lib/seo";
import { getBreadcrumbJsonLd, getServiceJsonLd } from "@/lib/schema";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

interface ServiceCategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return SERVICE_CATEGORIES.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: ServiceCategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getServiceBySlug(slug);
  if (!category) return {};

  return buildMetadata({
    title: category.seoTitle,
    description: category.seoDescription,
    path: `/services/${category.slug}`,
    image: category.image,
  });
}

export default async function ServiceCategoryPage({ params }: ServiceCategoryPageProps) {
  const { slug } = await params;
  const category = getServiceBySlug(slug);
  if (!category) notFound();

  const related = getRelatedServices(category.relatedSlugs);
  const serviceJsonLd = getServiceJsonLd(category);
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
    { name: category.title, path: `/services/${category.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Editorial Category Hero */}
      <section className="py-14 lg:py-22 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container">
          <nav aria-label="Breadcrumb" className="text-xs text-[#75675E] mb-8 flex items-center gap-2">
            <Link href="/" className="hover:text-[#49260F]">
              Home
            </Link>
            <span>/</span>
            <Link href="/services" className="hover:text-[#49260F]">
              Services
            </Link>
            <span>/</span>
            <span className="text-[#49260F] font-medium">{category.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="editorial-eyebrow text-[#C9974D]">
                {category.index} · {category.eyebrow}
              </p>
              <h1
                className="font-serif font-normal text-[#49260F] leading-[1.03]"
                style={{ fontSize: "var(--text-hero)" }}
              >
                {category.title}
              </h1>
              <p className="font-serif italic text-2xl text-[#49260F]/85">
                {category.heroHeadline}
              </p>
              <p className="text-base text-[#24201D]/85 leading-relaxed max-w-xl">
                {category.editorialDescription}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <BookingCTA
                  label={`Book ${category.shortTitle}`}
                  categorySlug={category.slug}
                  variant="primary"
                />
                <a
                  href={BUSINESS_CONFIG.contact.primaryPhoneHref}
                  className="inline-flex items-center gap-2 border border-[#49260F]/35 px-6 py-4 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F]"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Call for Pricing</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EditorialImage
                src={category.image}
                alt={category.imageAlt}
                priority
                aspectClass="aspect-[4/5]"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Treatment Menu */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF] border-b border-[#DFD5CA]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Available Treatments</p>
            <h2 className="font-serif text-4xl text-[#49260F]">Treatment Menu</h2>
            <p className="text-sm text-[#75675E] leading-relaxed">
              Additional charges may apply for extra hair length, product usage, or specialty
              finishing services. All pricing is confirmed transparently before your treatment
              begins.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#DFD5CA] border-y border-[#DFD5CA]">
            {category.treatments.map((treatment) => (
              <div
                key={treatment.id}
                className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-xl">
                  <h3 className="font-serif text-2xl text-[#49260F]">{treatment.name}</h3>
                  <p className="text-sm text-[#75675E] leading-relaxed">
                    {treatment.shortDescription}
                  </p>
                  {treatment.consultationNote && (
                    <p className="text-xs text-[#75675E]/80 italic">{treatment.consultationNote}</p>
                  )}
                </div>
                <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#C9974D] font-medium">
                    {treatment.priceLabel}
                  </span>
                  <BookingCTA
                    label="Book This Service"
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

      {/* Appointment Guide: Ideal For, What to Expect, Prep, Aftercare */}
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12">
          <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Who It’s For</p>
            <h2 className="font-serif text-3xl text-[#49260F]">Ideal For</h2>
            <ul className="space-y-2.5 text-sm text-[#24201D]/85 list-disc pl-5">
              {category.idealFor.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Your Visit</p>
            <h2 className="font-serif text-3xl text-[#49260F]">What to Expect</h2>
            <ul className="space-y-2.5 text-sm text-[#24201D]/85 list-disc pl-5">
              {category.whatToExpect.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Before You Arrive</p>
            <h2 className="font-serif text-3xl text-[#49260F]">Preparation</h2>
            <ul className="space-y-2.5 text-sm text-[#24201D]/85 list-disc pl-5">
              {category.preparation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">At Home</p>
            <h2 className="font-serif text-3xl text-[#49260F]">Aftercare</h2>
            <ul className="space-y-2.5 text-sm text-[#24201D]/85 list-disc pl-5">
              {category.aftercare.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQs & Location */}
      <section className="py-16 lg:py-24 bg-[#FFFFFF]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-6">
            <p className="editorial-eyebrow text-[#C9974D]">Common Questions</p>
            <h2 className="font-serif text-4xl text-[#49260F]">Frequently Asked Questions</h2>
            <div className="divide-y divide-[#DFD5CA] border-y border-[#DFD5CA]">
              {category.faqs.map((faq) => (
                <div key={faq.question} className="py-5 space-y-2">
                  <h3 className="font-serif text-2xl text-[#49260F]">{faq.question}</h3>
                  <p className="text-sm text-[#75675E] leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5 bg-[#F9F6F0] border border-[#DFD5CA] p-8 space-y-5 self-start">
            <p className="editorial-eyebrow text-[#C9974D]">Jersey City Salon</p>
            <h2 className="font-serif text-3xl text-[#49260F]">Visit Us</h2>
            <div className="flex items-start gap-3 text-sm text-[#24201D]">
              <MapPin className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p>{BUSINESS_CONFIG.primaryLocation.fullAddress}</p>
                <p className="text-xs text-[#75675E] mt-1">
                  {BUSINESS_CONFIG.primaryLocation.entranceInstructions}
                </p>
              </div>
            </div>
            <BookingCTA
              label={`Book ${category.shortTitle}`}
              categorySlug={category.slug}
              variant="primary"
              className="w-full"
            />
          </aside>
        </div>

        {/* Related Services */}
        <div className="editorial-container pt-16 mt-16 border-t border-[#DFD5CA]">
          <p className="editorial-eyebrow text-[#C9974D] mb-2">Continue Exploring</p>
          <h2 className="font-serif text-3xl text-[#49260F] mb-8">Related Services</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                href={`/services/${rel.slug}`}
                className="group bg-[#F9F6F0] border border-[#DFD5CA] p-6 flex items-center justify-between hover:border-[#49260F] transition-colors"
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">
                    {rel.index}
                  </p>
                  <p className="font-serif text-2xl text-[#49260F] group-hover:italic">
                    {rel.title}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#49260F]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <FinalConversionSection />
    </>
  );
}
