import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Terms & Conditions | Triza’s Beauty Salon",
  description: "Website terms and conditions for Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/terms-and-conditions",
});

export default function TermsPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0]">
      <div className="editorial-container max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="editorial-eyebrow text-[#C9974D]">Legal · Draft Pending Client Approval</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#49260F]">Terms &amp; Conditions</h1>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-6 text-sm text-[#24201D]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Service Information &amp; Pricing</h2>
            <p>
              Service descriptions on this website are provided for informational purposes. Exact
              pricing and appointment duration may vary depending on hair length, density, product
              requirements, or customization discussed during your in-salon consultation.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">No Medical Advice</h2>
            <p>
              Salon facials, waxing, and personal care recommendations are cosmetic in nature and do
              not constitute medical or dermatological advice.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Contact</h2>
            <p>
              Questions about these terms may be directed to {BUSINESS_CONFIG.name} at{" "}
              {BUSINESS_CONFIG.primaryLocation.fullAddress} or{" "}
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
