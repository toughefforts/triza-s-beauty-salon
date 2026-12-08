import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Clock, ArrowUpRight } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = buildMetadata({
  title: "Contact Us | Triza’s Beauty Salon in Jersey City, NJ",
  description:
    "Call, visit, or send an enquiry to Triza’s Beauty Salon at 3000 John F. Kennedy Blvd, Suite 315 B, Jersey City, NJ 07306.",
  path: "/contact",
});

const CONTACT_FAQS = [
  {
    q: "How do I reach the third-floor salon entrance?",
    a: "At 3000 John F. Kennedy Blvd, enter via the access behind the grocery shopping area and take the stairs or elevator to the Third Floor, Suite 315 B.",
  },
  {
    q: "Should I call ahead for Sunday hours?",
    a: "Yes—public listings note 10:00 AM – 7:00 PM on Sundays, and we recommend calling ahead to confirm Sunday availability before visiting.",
  },
  {
    q: "Can I request pricing for hair coloring or bridal styling here?",
    a: "Yes. Share your hair length, service goals, and target date in the enquiry form, or call us directly for an immediate consultation.",
  },
];

export default function ContactPage() {
  const loc = BUSINESS_CONFIG.primaryLocation;

  return (
    <>
      <section className="py-16 lg:py-24 bg-[#F9F6F0] border-b border-[#DFD5CA]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <p className="editorial-eyebrow text-[#C9974D]">Get in Touch</p>
              <AnimatedHeading
                as="h1"
                className="font-serif font-normal text-[#49260F] leading-[1.03]"
                style={{ fontSize: "var(--text-hero)" }}
              >
                Contact <span className="italic">Triza’s</span>
              </AnimatedHeading>
              <p className="text-base text-[#75675E] leading-relaxed">
                Have a question about hair coloring, eyebrow threading, pricing, or group occasion
                appointments? Call us or send a note below.
              </p>
            </div>

            <div className="space-y-5 pt-4 border-t border-[#DFD5CA] text-sm text-[#24201D]">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#49260F]">{loc.name}</p>
                  <p>{loc.fullAddress}</p>
                  <p className="text-xs text-[#75675E] mt-1">{loc.entranceInstructions}</p>
                  <a
                    href={loc.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#49260F] mt-2 hover:text-[#C9974D]"
                  >
                    <span>Open in Google Maps</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <a
                    href={loc.phoneHref}
                    className="font-medium text-[#49260F] hover:text-[#C9974D]"
                  >
                    {loc.phone}
                  </a>
                  <p className="text-xs text-[#75675E]">
                    Secondary listed number: {BUSINESS_CONFIG.contact.secondaryPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-[#C9974D] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p>Monday – Saturday: 10:00 AM – 8:00 PM</p>
                  <p>Sunday: 10:00 AM – 7:00 PM (please call ahead to confirm)</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* Pre-Visit Quick Answers */}
      <section className="py-16 lg:py-20 bg-[#FFFFFF]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="editorial-eyebrow text-[#C9974D]">Quick Answers</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#49260F]">
              Before You Message or Visit
            </h2>
            <p className="text-sm text-[#75675E] leading-relaxed">
              Looking to schedule an appointment right away? Use our{" "}
              <Link href="/book" className="underline text-[#49260F]">
                online booking page
              </Link>{" "}
              or call us directly.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#DFD5CA] border-y border-[#DFD5CA]">
            {CONTACT_FAQS.map((item) => (
              <div key={item.q} className="py-5 space-y-1.5">
                <h3 className="font-serif text-2xl text-[#49260F]">{item.q}</h3>
                <p className="text-sm text-[#75675E] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
