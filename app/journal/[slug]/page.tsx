import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock, Calendar } from "lucide-react";
import { JOURNAL_ARTICLES, getArticleBySlug } from "@/content/journal";
import { getServiceBySlug } from "@/content/services";
import { buildMetadata } from "@/lib/seo";
import { getBlogPostingJsonLd, getBreadcrumbJsonLd } from "@/lib/schema";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { BookingCTA } from "@/components/ui/BookingCTA";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

interface JournalDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return JOURNAL_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: JournalDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return {};

  return buildMetadata({
    title: `${article.title} | The Beauty Edit`,
    description: article.excerpt,
    path: `/journal/${article.slug}`,
    image: article.image,
  });
}

export default async function JournalDetailPage({ params }: JournalDetailPageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const relatedService = getServiceBySlug(article.relatedServiceSlug);
  const recommendedArticles = JOURNAL_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const blogJsonLd = getBlogPostingJsonLd(article);
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Beauty Journal", path: "/journal" },
    { name: article.title, path: `/journal/${article.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <article className="bg-[#F9F6F0]">
        {/* Immersive Split Editorial Hero */}
        <header className="py-12 lg:py-20 border-b border-[#DFD5CA]">
          <div className="editorial-container space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href="/journal"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#75675E] hover:text-[#49260F]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to The Beauty Edit</span>
              </Link>

              <nav aria-label="Breadcrumb" className="text-xs text-[#75675E] flex items-center gap-2">
                <Link href="/" className="hover:text-[#49260F]">
                  Home
                </Link>
                <span>/</span>
                <Link href="/journal" className="hover:text-[#49260F]">
                  Journal
                </Link>
                <span>/</span>
                <span className="text-[#49260F] font-medium">{article.category}</span>
              </nav>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.16em] text-[#75675E]">
                  <span className="text-[#C9974D] font-medium">{article.category}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#C9974D]" aria-hidden="true" />
                    <span>{article.publishedAt}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#C9974D]" aria-hidden="true" />
                    <span>{article.readTime}</span>
                  </span>
                </div>

                <AnimatedHeading
                  as="h1"
                  className="font-serif font-normal text-[#49260F] leading-[1.04]"
                  style={{ fontSize: "var(--text-h2)" }}
                >
                  {article.title}
                </AnimatedHeading>

                <div className="gold-hairline w-24" aria-hidden="true" />

                <p className="text-base sm:text-lg text-[#24201D]/85 leading-relaxed">
                  {article.excerpt}
                </p>

                <p className="text-xs uppercase tracking-[0.16em] text-[#75675E]">
                  By {article.author}
                </p>
              </div>

              <div className="lg:col-span-6">
                <EditorialImage
                  src={article.image}
                  alt={article.imageAlt}
                  priority
                  aspectClass="aspect-[4/3]"
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  parallax
                />
              </div>
            </div>
          </div>
        </header>

        {/* Two-Column Reading Experience: Sticky TOC + Article Body */}
        <div className="editorial-container py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Sticky Left Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-6 space-y-4">
              <p className="editorial-eyebrow text-[#C9974D]">In This Article</p>
              <nav aria-label="Table of Contents">
                <ol className="space-y-3 border-l border-[#DFD5CA] pl-4">
                  {article.sections.map((section, idx) => (
                    <li key={section.heading}>
                      <a
                        href={`#section-${idx}`}
                        className="text-sm text-[#75675E] hover:text-[#49260F] transition-colors flex items-baseline gap-2.5"
                      >
                        <span className="font-serif italic text-[#C9974D]">0{idx + 1}</span>
                        <span>{section.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>

            {relatedService && (
              <div className="bg-[#49260F] text-[#F9F6F0] p-6 space-y-4">
                <p className="editorial-eyebrow text-[#C9974D]">Featured Salon Service</p>
                <h2 className="font-serif text-2xl text-[#F9F6F0]">{relatedService.title}</h2>
                <p className="text-xs text-[#F9F6F0]/80 leading-relaxed">
                  {relatedService.summary}
                </p>
                <BookingCTA
                  label={`Book ${relatedService.shortTitle}`}
                  categorySlug={relatedService.slug}
                  variant="light"
                  className="w-full px-5 py-3 text-xs"
                />
              </div>
            )}
          </aside>

          {/* Main Reading Column */}
          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-12 space-y-10">
            {article.sections.map((section, idx) => (
              <section
                key={section.heading}
                id={`section-${idx}`}
                className="scroll-mt-28 space-y-4"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-serif italic text-2xl text-[#C9974D]">0{idx + 1}.</span>
                  <h2 className="font-serif text-3xl text-[#49260F] leading-snug">
                    {section.heading}
                  </h2>
                </div>
                {section.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className={`text-base text-[#24201D]/85 leading-relaxed ${
                      idx === 0 && pIdx === 0
                        ? "first-letter:font-serif first-letter:text-5xl first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#49260F]"
                        : ""
                    }`}
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}

            {/* Editorial Pull-Quote Callout */}
            <blockquote className="bg-[#F9F6F0] border-l-2 border-[#C9974D] p-6 sm:p-8 space-y-2">
              <p className="font-serif italic text-2xl text-[#49260F] leading-relaxed">
                “Thoughtful preparation and consistent daily care turn a single salon visit into
                weeks of effortless confidence.”
              </p>
              <footer className="text-xs uppercase tracking-[0.16em] text-[#75675E]">
                Triza’s Beauty Salon · Journal Square, Jersey City
              </footer>
            </blockquote>

            {relatedService && (
              <div className="pt-8 border-t border-[#DFD5CA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="editorial-eyebrow text-[#C9974D]">Ready for Your Visit?</p>
                  <p className="font-serif text-2xl text-[#49260F]">{relatedService.title}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <BookingCTA
                    label={`Book ${relatedService.shortTitle}`}
                    categorySlug={relatedService.slug}
                    variant="primary"
                    className="px-5 py-3 text-xs"
                  />
                  <Link
                    href={`/services/${relatedService.slug}`}
                    className="inline-flex items-center gap-1.5 border border-[#49260F]/35 px-5 py-3 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:border-[#49260F]"
                  >
                    <span>Explore Service</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Article Recommendations */}
        <section className="py-16 lg:py-24 bg-[#FFFFFF] border-t border-[#DFD5CA]">
          <div className="editorial-container space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="editorial-eyebrow text-[#C9974D]">Continue Reading</p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
                  More from The Beauty Edit
                </h2>
              </div>
              <Link
                href="/journal"
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#49260F] border-b border-[#49260F]/40 pb-1 hover:text-[#C9974D]"
              >
                <span>All Articles</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {recommendedArticles.map((rec) => (
                <article
                  key={rec.slug}
                  className="group bg-[#F9F6F0] border border-[#DFD5CA] p-5 flex flex-col justify-between"
                >
                  <div>
                    <Link href={`/journal/${rec.slug}`} className="block">
                      <EditorialImage
                        src={rec.image}
                        alt={rec.imageAlt}
                        aspectClass="aspect-[16/10]"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    </Link>
                    <div className="pt-4 space-y-2">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9974D]">
                        {rec.category} · {rec.readTime}
                      </p>
                      <h3 className="font-serif text-2xl text-[#49260F] leading-snug group-hover:italic">
                        <Link href={`/journal/${rec.slug}`}>{rec.title}</Link>
                      </h3>
                    </div>
                  </div>
                  <Link
                    href={`/journal/${rec.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] hover:text-[#C9974D] font-medium pt-4"
                  >
                    <span>Read Story</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </article>

      <FinalConversionSection />
    </>
  );
}
