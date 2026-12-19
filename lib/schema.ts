import { BUSINESS_CONFIG } from "@/config/business";
import { JournalArticle, ServiceCategory } from "@/types/salon";

export function getWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BUSINESS_CONFIG.siteUrl}/#website`,
    name: BUSINESS_CONFIG.name,
    url: BUSINESS_CONFIG.siteUrl,
    inLanguage: BUSINESS_CONFIG.language,
    publisher: {
      "@id": `${BUSINESS_CONFIG.siteUrl}/#beautysalon`,
    },
  };
}

export function getBeautySalonJsonLd() {
  const loc = BUSINESS_CONFIG.primaryLocation;
  const sameAs = [
    ...BUSINESS_CONFIG.socials.map((s) => s.href),
    BUSINESS_CONFIG.booking.googleBusinessProfileUrl,
  ].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": ["BeautySalon", "LocalBusiness"],
    "@id": `${BUSINESS_CONFIG.siteUrl}/#beautysalon`,
    name: BUSINESS_CONFIG.name,
    description: BUSINESS_CONFIG.description,
    url: BUSINESS_CONFIG.siteUrl,
    telephone: loc.phone,
    email: BUSINESS_CONFIG.contact.email,
    priceRange: "$$",
    currenciesAccepted: BUSINESS_CONFIG.currency,
    image: `${BUSINESS_CONFIG.siteUrl}/images/hero/trizas-beauty-salon-jersey-city-hero.webp`,
    logo: `${BUSINESS_CONFIG.siteUrl}/images/brand/trizas-beauty-salon-logo.png`,
    sameAs,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${loc.street}, ${loc.suite}`,
      addressLocality: loc.city,
      addressRegion: loc.state,
      postalCode: loc.zip,
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: loc.coordinates.lat,
      longitude: loc.coordinates.lng,
    },
    hasMap: loc.googleMapsUrl,
    openingHoursSpecification: loc.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.day,
      opens: h.opens,
      closes: h.closes,
    })),
  };
}

export function getServiceJsonLd(category: ServiceCategory) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: category.title,
    description: category.summary,
    serviceType: category.title,
    provider: {
      "@type": "BeautySalon",
      name: BUSINESS_CONFIG.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: `${BUSINESS_CONFIG.primaryLocation.street}, ${BUSINESS_CONFIG.primaryLocation.suite}`,
        addressLocality: BUSINESS_CONFIG.primaryLocation.city,
        addressRegion: BUSINESS_CONFIG.primaryLocation.state,
        postalCode: BUSINESS_CONFIG.primaryLocation.zip,
        addressCountry: "US",
      },
    },
    areaServed: {
      "@type": "City",
      name: "Jersey City",
    },
  };
}

export function getBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${BUSINESS_CONFIG.siteUrl}${item.path}`,
    })),
  };
}

export function getBlogPostingJsonLd(article: JournalArticle) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    author: {
      "@type": "Organization",
      name: BUSINESS_CONFIG.name,
    },
    publisher: {
      "@type": "Organization",
      name: BUSINESS_CONFIG.name,
      logo: {
        "@type": "ImageObject",
        url: `${BUSINESS_CONFIG.siteUrl}/images/brand/trizas-beauty-salon-logo.png`,
      },
    },
    image: `${BUSINESS_CONFIG.siteUrl}${article.image}`,
    mainEntityOfPage: `${BUSINESS_CONFIG.siteUrl}/journal/${article.slug}`,
  };
}
