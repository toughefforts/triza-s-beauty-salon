import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Accessibility Information | Triza’s Beauty Salon",
  description:
    "Digital and salon accessibility information for Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/accessibility",
});

export default function AccessibilityPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0]">
      <div className="editorial-container max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="editorial-eyebrow text-[#C9974D]">Inclusivity &amp; Access</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#49260F]">
            Accessibility Information
          </h1>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-6 text-sm text-[#24201D]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Digital Accessibility</h2>
            <p>
              We strive to make {BUSINESS_CONFIG.name}’s website usable and welcoming for all
              visitors, following WCAG 2.2 Level AA principles—including keyboard navigation, clear
              focus indicators, accessible form labels, semantic landmarks, and support for reduced
              motion preferences.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Salon Visit Assistance</h2>
            <p>
              Our salon is located on the third floor at {BUSINESS_CONFIG.primaryLocation.street},{" "}
              {BUSINESS_CONFIG.primaryLocation.suite}. If you need assistance with directions,
              access, or booking an appointment by phone, please call us at{" "}
              <a href={BUSINESS_CONFIG.contact.primaryPhoneHref} className="underline text-[#49260F]">
                {BUSINESS_CONFIG.contact.primaryPhone}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
