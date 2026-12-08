import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, MapPin, Phone, Clock } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { SERVICE_CATEGORIES } from "@/content/services";

export function Footer() {
  const currentYear = new Date().getFullYear();
  const loc = BUSINESS_CONFIG.primaryLocation;

  return (
    <footer className="bg-[#24201D] text-[#F9F6F0] pt-20 pb-28 lg:pb-14 border-t border-[#49260F]/40">
      <div className="editorial-container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-[#F9F6F0]/15">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link
              href="/"
              aria-label={`${BUSINESS_CONFIG.name} — Return to homepage`}
              className="inline-block focus-visible:outline-2"
            >
              <Image
                src="/images/brand/trizas-beauty-salon-logo-light.png"
                alt="Triza’s Beauty Salon"
                width={192}
                height={64}
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </Link>
            <p className="font-serif text-2xl text-[#F9F6F0] italic">
              {BUSINESS_CONFIG.tagline}
            </p>
            <p className="text-sm text-[#F9F6F0]/75 leading-relaxed max-w-sm">
              {BUSINESS_CONFIG.description}
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C9974D] hover:text-[#F9F6F0] transition-colors font-medium"
              >
                <span>Book Your Visit</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C9974D] font-medium">
              Explore
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F9F6F0]/80">
              {[
                { label: "Home", href: "/" },
                { label: "About Us", href: "/about" },
                { label: "All Services", href: "/services" },
                { label: "Gallery", href: "/gallery" },
                { label: "Customer Reviews", href: "/reviews" },
                { label: "Beauty Journal", href: "/journal" },
                { label: "Locations", href: "/locations" },
                { label: "Contact Us", href: "/contact" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[#C9974D] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services Column */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C9974D] font-medium">
              Services
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F9F6F0]/80">
              {SERVICE_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/services/${category.slug}`}
                    className="hover:text-[#C9974D] transition-colors"
                  >
                    {category.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Location Column */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C9974D] font-medium">
              Jersey City Salon
            </h2>
            <div className="space-y-3 text-sm text-[#F9F6F0]/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p>{loc.street}</p>
                  <p>{loc.suite}</p>
                  <p>
                    {loc.city}, {loc.state} {loc.zip}
                  </p>
                  <a
                    href={loc.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#C9974D] mt-1.5 hover:underline"
                  >
                    <span>Google Maps Directions</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#C9974D] shrink-0" aria-hidden="true" />
                <a href={loc.phoneHref} className="hover:text-[#C9974D] transition-colors">
                  {loc.phone}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                <div className="text-xs space-y-1 text-[#F9F6F0]/75">
                  <p>Mon – Sat: 10:00 AM – 8:00 PM</p>
                  <p>Sunday: 10:00 AM – 7:00 PM (confirm ahead)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F9F6F0]/60">
          <p>
            © {currentYear} {BUSINESS_CONFIG.name}. All rights reserved. Jersey City, New Jersey.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/privacy-policy" className="hover:text-[#F9F6F0] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="hover:text-[#F9F6F0] transition-colors">
              Terms & Conditions
            </Link>
            <Link href="/booking-policy" className="hover:text-[#F9F6F0] transition-colors">
              Booking & Cancellation Policy
            </Link>
            <Link href="/accessibility" className="hover:text-[#F9F6F0] transition-colors">
              Accessibility
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
