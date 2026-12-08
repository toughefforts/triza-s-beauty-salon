import type { Metadata } from "next";
import { BUSINESS_CONFIG } from "@/config/business";

interface PageMetadataOptions {
  title: string;
  description: string;
  path?: string;
  image?: string;
}

export function buildMetadata({
  title,
  description,
  path = "/",
  image = "/images/hero/trizas-beauty-salon-jersey-city-hero.webp",
}: PageMetadataOptions): Metadata {
  const url = new URL(path, BUSINESS_CONFIG.siteUrl).toString();
  const imageUrl = new URL(image, BUSINESS_CONFIG.siteUrl).toString();

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: BUSINESS_CONFIG.name,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 1500,
          alt: `${BUSINESS_CONFIG.name} — ${title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
