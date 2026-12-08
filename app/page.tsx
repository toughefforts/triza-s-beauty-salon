import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { HeroSection } from "@/components/home/HeroSection";
import { TrustStrip } from "@/components/home/TrustStrip";
import { BrandStorySplit } from "@/components/home/BrandStorySplit";
import { ServiceShowcase } from "@/components/home/ServiceShowcase";
import { SignatureServices } from "@/components/home/SignatureServices";
import { TransformationGallery } from "@/components/home/TransformationGallery";
import { TrizaExperience } from "@/components/home/TrizaExperience";
import { BeautyFinder } from "@/components/home/BeautyFinder";
import { TestimonialSection } from "@/components/home/TestimonialSection";
import { BeautyJournalPreview } from "@/components/home/BeautyJournalPreview";
import { LocationSection } from "@/components/home/LocationSection";
import { FinalConversionSection } from "@/components/home/FinalConversionSection";

export const metadata: Metadata = buildMetadata({
  title: "Triza’s Beauty Salon | Beauty & Hair Salon in Jersey City, NJ",
  description:
    "Discover hair styling, eyebrow threading, facials, nail care and waxing at Triza’s Beauty Salon in Jersey City, NJ. Explore services and book your appointment.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustStrip />
      <BrandStorySplit />
      <ServiceShowcase />
      <SignatureServices />
      <TransformationGallery />
      <TrizaExperience />
      <BeautyFinder />
      <TestimonialSection />
      <BeautyJournalPreview />
      <LocationSection />
      <FinalConversionSection />
    </>
  );
}
