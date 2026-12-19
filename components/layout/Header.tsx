"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ChevronDown, Menu, X, ArrowUpRight, Phone } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { SERVICE_CATEGORIES } from "@/content/services";
import { trackEvent } from "@/lib/analytics";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Gallery", href: "/gallery" },
  { label: "Reviews", href: "/reviews" },
  { label: "Journal", href: "/journal" },
  { label: "Contact", href: "/contact" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePreviewSlug, setActivePreviewSlug] = useState(SERVICE_CATEGORIES[0].slug);
  const headerRef = useRef<HTMLElement | null>(null);
  const megaRef = useRef<HTMLDivElement | null>(null);
  const prefetchedRef = useRef<Set<string>>(new Set());

  const prefetchRoute = useCallback(
    (href: string) => {
      if (!href || href === pathname || prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [pathname, router]
  );

  const prefetchServiceCategories = useCallback(() => {
    prefetchRoute("/services");
    for (const cat of SERVICE_CATEGORIES) {
      prefetchRoute(`/services/${cat.slug}`);
    }
  }, [prefetchRoute]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let ctx: gsap.Context | null = null;
    let played = false;

    const playEntrance = () => {
      if (played) return;
      played = true;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(".header-topbar", {
          y: -14,
          opacity: 0,
          duration: 0.55,
          clearProps: "transform,opacity",
        })
          .from(
            ".header-brand",
            {
              y: -10,
              opacity: 0,
              duration: 0.5,
              clearProps: "transform,opacity",
            },
            "-=0.35"
          )
          .from(
            ".header-nav-item",
            {
              y: -8,
              opacity: 0,
              duration: 0.45,
              stagger: 0.05,
              clearProps: "transform,opacity",
            },
            "-=0.35"
          )
          .from(
            ".header-cta",
            {
              y: -8,
              opacity: 0,
              duration: 0.45,
              clearProps: "transform,opacity",
            },
            "-=0.3"
          );
      }, el);
    };

    if (document.documentElement.dataset.introPending === "true") {
      window.addEventListener("trizas:intro-complete", playEntrance, { once: true });
      const fallback = window.setTimeout(playEntrance, 4300);
      return () => {
        window.removeEventListener("trizas:intro-complete", playEntrance);
        window.clearTimeout(fallback);
        ctx?.revert();
      };
    }

    playEntrance();
    return () => {
      ctx?.revert();
    };
  }, []);

  useEffect(() => {
    const routesToPrefetch = [
      "/book",
      "/services",
      "/about",
      "/gallery",
      "/reviews",
      "/journal",
      "/contact",
      "/locations",
      "/",
    ];
    const prefetchAll = () => {
      for (const route of routesToPrefetch) {
        prefetchRoute(route);
      }
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(prefetchAll, { timeout: 800 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(prefetchAll, 150);
    return () => window.clearTimeout(timer);
  }, [prefetchRoute]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const previewService =
    SERVICE_CATEGORIES.find((s) => s.slug === activePreviewSlug) ?? SERVICE_CATEGORIES[0];

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full">
      {BUSINESS_CONFIG.announcement.enabled && (
        <div className="header-topbar bg-[#49260F] text-[#F9F6F0] text-[11px] sm:text-xs tracking-[0.14em] uppercase">
          <div className="editorial-container flex items-center justify-between py-2 gap-4">
            <p className="hidden md:block truncate font-normal text-[#F9F6F0]/90">
              {BUSINESS_CONFIG.announcement.text}
            </p>
            <p className="md:hidden truncate font-normal text-[#F9F6F0]/90">
              Jersey City · Mon–Sat 10 AM–8 PM
            </p>
            <div className="shrink-0 flex items-center gap-4 sm:gap-5">
              <a
                href={BUSINESS_CONFIG.contact.primaryPhoneHref}
                onClick={() => trackEvent("phone_click", { location: "announcement_bar" })}
                aria-label={`Call Triza’s Beauty Salon at ${BUSINESS_CONFIG.contact.primaryPhone}`}
                className="inline-flex items-center gap-1.5 text-[#F9F6F0]/95 hover:text-[#C9974D] transition-colors font-medium tracking-[0.1em]"
              >
                <Phone className="h-3 w-3 text-[#C9974D]" aria-hidden="true" />
                <span>{BUSINESS_CONFIG.contact.primaryPhone}</span>
              </a>
              <span aria-hidden="true" className="hidden sm:inline-block h-3 w-px bg-[#F9F6F0]/25" />
              <Link
                href={BUSINESS_CONFIG.announcement.ctaHref}
                prefetch={true}
                onMouseEnter={() => prefetchRoute(BUSINESS_CONFIG.announcement.ctaHref)}
                onFocus={() => prefetchRoute(BUSINESS_CONFIG.announcement.ctaHref)}
                onTouchStart={() => prefetchRoute(BUSINESS_CONFIG.announcement.ctaHref)}
                onClick={() => trackEvent("book_appointment_click", { location: "announcement_bar" })}
                className="hidden sm:inline-flex items-center gap-1 text-[#C9974D] hover:text-[#F9F6F0] transition-colors font-medium"
              >
                <span>{BUSINESS_CONFIG.announcement.ctaLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      <div
        ref={megaRef}
        className={`relative border-b transition-all duration-500 ease-out ${
          scrolled
            ? "bg-[#F9F6F0]/95 backdrop-blur-md border-[#DFD5CA] py-2.5 shadow-[0_8px_28px_rgba(73,38,15,0.06)]"
            : "bg-[#F9F6F0]/90 backdrop-blur-sm border-[#DFD5CA]/60 py-4"
        }`}
      >
        <div className="editorial-container flex items-center justify-between gap-6">
          {/* Original Triza's Beauty Salon Logo */}
          <Link
            href="/"
            prefetch={true}
            onMouseEnter={() => prefetchRoute("/")}
            onFocus={() => prefetchRoute("/")}
            onTouchStart={() => prefetchRoute("/")}
            aria-label={`${BUSINESS_CONFIG.name} — Return to homepage`}
            className="header-brand shrink-0 flex items-center focus-visible:outline-2"
          >
            <Image
              src="/images/brand/trizas-beauty-salon-logo.png"
              alt="Triza’s Beauty Salon"
              width={164}
              height={52}
              priority
              className={`w-auto object-contain transition-all duration-500 ${
                scrolled ? "h-9 sm:h-10" : "h-10 sm:h-12"
              }`}
            />
          </Link>

          {/* Desktop Center Navigation */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-9">
            <Link
              href="/"
              prefetch={true}
              onMouseEnter={() => prefetchRoute("/")}
              onFocus={() => prefetchRoute("/")}
              onTouchStart={() => prefetchRoute("/")}
              className={`header-nav-item group relative text-xs uppercase tracking-[0.16em] py-1 transition-colors ${
                pathname === "/"
                  ? "text-[#49260F] font-semibold"
                  : "text-[#24201D] hover:text-[#49260F]"
              }`}
            >
              <span>Home</span>
              <span
                aria-hidden="true"
                className={`absolute left-0 -bottom-0.5 h-px bg-[#C9974D] transition-all duration-300 ${
                  pathname === "/" ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </Link>

            <Link
              href="/about"
              prefetch={true}
              onMouseEnter={() => prefetchRoute("/about")}
              onFocus={() => prefetchRoute("/about")}
              onTouchStart={() => prefetchRoute("/about")}
              className={`header-nav-item group relative text-xs uppercase tracking-[0.16em] py-1 transition-colors ${
                pathname === "/about"
                  ? "text-[#49260F] font-semibold"
                  : "text-[#24201D] hover:text-[#49260F]"
              }`}
            >
              <span>About</span>
              <span
                aria-hidden="true"
                className={`absolute left-0 -bottom-0.5 h-px bg-[#C9974D] transition-all duration-300 ${
                  pathname === "/about" ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </Link>

            {/* Services Mega Menu Trigger (click + keyboard accessible) */}
            <button
              type="button"
              aria-expanded={megaOpen}
              aria-controls="services-mega-menu"
              onMouseEnter={prefetchServiceCategories}
              onFocus={prefetchServiceCategories}
              onTouchStart={prefetchServiceCategories}
              onClick={() => {
                prefetchServiceCategories();
                setMegaOpen((prev) => !prev);
              }}
              className={`header-nav-item group relative inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] py-1 transition-colors cursor-pointer ${
                pathname.startsWith("/services")
                  ? "text-[#49260F] font-semibold"
                  : "text-[#24201D] hover:text-[#49260F]"
              }`}
            >
              <span>Services</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  megaOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className={`absolute left-0 -bottom-0.5 h-px bg-[#C9974D] transition-all duration-300 ${
                  pathname.startsWith("/services") ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </button>

            {NAV_LINKS.slice(2).map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onMouseEnter={() => prefetchRoute(item.href)}
                  onFocus={() => prefetchRoute(item.href)}
                  onTouchStart={() => prefetchRoute(item.href)}
                  className={`header-nav-item group relative text-xs uppercase tracking-[0.16em] py-1 transition-colors ${
                    isActive
                      ? "text-[#49260F] font-semibold"
                      : "text-[#24201D] hover:text-[#49260F]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 -bottom-0.5 h-px bg-[#C9974D] transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right CTA (Clean, phone moved to top bar) */}
          <div className="header-cta hidden lg:flex items-center">
            <Link
              href="/book"
              prefetch={true}
              onMouseEnter={() => prefetchRoute("/book")}
              onFocus={() => prefetchRoute("/book")}
              onTouchStart={() => prefetchRoute("/book")}
              onClick={() => trackEvent("book_appointment_click", { location: "header_cta" })}
              className="group inline-flex items-center gap-2 bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] px-6 py-3 text-xs uppercase tracking-[0.15em] font-medium transition-all duration-300 hover:-translate-y-0.5"
            >
              <span>Book Appointment</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => {
              prefetchServiceCategories();
              setMobileOpen((prev) => !prev);
            }}
            className="lg:hidden inline-flex items-center justify-center p-2 text-[#49260F] border border-[#DFD5CA]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Services Mega Menu Panel */}
        {megaOpen && (
          <div
            id="services-mega-menu"
            role="region"
            aria-label="Services Menu"
            className="hidden lg:block absolute left-0 right-0 top-full bg-[#F9F6F0] border-b border-[#DFD5CA] shadow-[0_24px_48px_rgba(36,32,29,0.08)]"
          >
            <div className="editorial-container py-8 grid grid-cols-12 gap-8 items-start">
              <div className="col-span-7 grid grid-cols-2 gap-x-8 gap-y-4">
                {SERVICE_CATEGORIES.map((category) => (
                  <Link
                    key={category.slug}
                    href={`/services/${category.slug}`}
                    prefetch={true}
                    onMouseEnter={() => {
                      setActivePreviewSlug(category.slug);
                      prefetchRoute(`/services/${category.slug}`);
                    }}
                    onFocus={() => {
                      setActivePreviewSlug(category.slug);
                      prefetchRoute(`/services/${category.slug}`);
                    }}
                    onTouchStart={() => prefetchRoute(`/services/${category.slug}`)}
                    className="group block border-b border-[#DFD5CA]/70 pb-3 transition-colors hover:border-[#49260F]"
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="font-serif text-xl text-[#49260F] group-hover:italic">
                        {category.title}
                      </span>
                      <span className="text-[11px] tracking-[0.18em] text-[#C9974D]">
                        {category.index}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#75675E] line-clamp-1">
                      {category.summary}
                    </p>
                  </Link>
                ))}
                <div className="col-span-2 pt-2 flex items-center justify-between">
                  <Link
                    href="/services"
                    prefetch={true}
                    onMouseEnter={() => prefetchRoute("/services")}
                    onFocus={() => prefetchRoute("/services")}
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#49260F] font-medium hover:text-[#C9974D]"
                  >
                    <span>View Complete Service Directory</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="col-span-5 grid grid-cols-5 gap-5 bg-[#FFFFFF] p-4 border border-[#DFD5CA]">
                <div className="col-span-2 relative aspect-[4/5] overflow-hidden bg-[#E7D8CB]/40">
                  <Image
                    src={previewService.image}
                    alt={previewService.imageAlt}
                    fill
                    sizes="200px"
                    className="object-cover"
                  />
                </div>
                <div className="col-span-3 flex flex-col justify-between py-1">
                  <div>
                    <p className="editorial-eyebrow">{previewService.eyebrow}</p>
                    <h3 className="font-serif text-2xl text-[#49260F] mt-1">
                      {previewService.title}
                    </h3>
                    <p className="text-xs text-[#75675E] mt-2 leading-relaxed">
                      {previewService.summary}
                    </p>
                  </div>
                  <Link
                    href={`/book?category=${previewService.slug}`}
                    prefetch={true}
                    onMouseEnter={() => prefetchRoute(`/book?category=${previewService.slug}`)}
                    onFocus={() => prefetchRoute(`/book?category=${previewService.slug}`)}
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F] font-medium mt-4 hover:text-[#C9974D]"
                  >
                    <span>Book {previewService.shortTitle}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen Mobile Navigation Overlay */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="lg:hidden fixed inset-0 top-24 z-50 bg-[#F9F6F0] overflow-y-auto px-6 py-8 flex flex-col justify-between"
        >
          <div className="space-y-6">
            <nav aria-label="Mobile main navigation" className="flex flex-col space-y-3">
              {[
                { label: "Home", href: "/" },
                { label: "About Us", href: "/about" },
                { label: "All Services", href: "/services" },
                { label: "Gallery", href: "/gallery" },
                { label: "Reviews", href: "/reviews" },
                { label: "Beauty Journal", href: "/journal" },
                { label: "Locations", href: "/locations" },
                { label: "Contact", href: "/contact" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onTouchStart={() => prefetchRoute(item.href)}
                  onFocus={() => prefetchRoute(item.href)}
                  className="font-serif text-3xl text-[#49260F] border-b border-[#DFD5CA]/70 pb-2.5 flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-[#C9974D]" aria-hidden="true" />
                </Link>
              ))}
            </nav>

            <div className="pt-2">
              <p className="editorial-eyebrow mb-3">Service Categories</p>
              <div className="grid grid-cols-2 gap-2.5">
                {SERVICE_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/services/${cat.slug}`}
                    prefetch={true}
                    onTouchStart={() => prefetchRoute(`/services/${cat.slug}`)}
                    onFocus={() => prefetchRoute(`/services/${cat.slug}`)}
                    className="text-xs text-[#24201D] bg-[#FFFFFF] border border-[#DFD5CA] px-3 py-2.5"
                  >
                    {cat.shortTitle}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-8 pb-20 space-y-3">
            <Link
              href="/book"
              prefetch={true}
              onTouchStart={() => prefetchRoute("/book")}
              onFocus={() => prefetchRoute("/book")}
              onClick={() => trackEvent("book_appointment_click", { location: "mobile_menu" })}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#49260F] text-[#F9F6F0] py-4 text-xs uppercase tracking-[0.16em] font-medium"
            >
              <span>Book an Appointment</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={BUSINESS_CONFIG.contact.primaryPhoneHref}
              className="w-full inline-flex items-center justify-center gap-2 border border-[#49260F] text-[#49260F] py-3.5 text-xs uppercase tracking-[0.16em]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Call {BUSINESS_CONFIG.contact.primaryPhone}</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
