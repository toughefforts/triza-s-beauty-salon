import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy | Triza’s Beauty Salon",
  description: "Draft privacy policy for Triza’s Beauty Salon in Jersey City, NJ.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <section className="py-16 lg:py-24 bg-[#F9F6F0]">
      <div className="editorial-container max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="editorial-eyebrow text-[#C9974D]">Legal · Draft Pending Client Approval</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#49260F]">Privacy Policy</h1>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-6 text-sm text-[#24201D]/85 leading-relaxed">
          <p>
            This Privacy Policy describes how {BUSINESS_CONFIG.name} (“we,” “our,” or “the Salon”)
            handles information submitted through this website.
          </p>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Information You Provide</h2>
            <p>
              When you submit a contact enquiry or appointment request, we collect only the details
              needed to respond to you—such as your name, telephone number, email address, and
              service preference. We do not collect or store payment card details on this website.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Third-Party Booking &amp; Maps</h2>
            <p>
              Online scheduling links may direct you to Square, and interactive maps load Google Maps
              when requested. Those services operate under their own privacy policies.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#49260F]">Contact Regarding Privacy</h2>
            <p>
              To update or request removal of your enquiry details, please call{" "}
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
