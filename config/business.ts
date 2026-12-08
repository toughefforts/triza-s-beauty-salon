export interface OpeningHoursEntry {
  day: string;
  shortDay: string;
  hours: string;
  opens: string;
  closes: string;
  note?: string;
}

export interface LocationConfig {
  id: string;
  name: string;
  status: "verified" | "unconfirmed";
  street: string;
  suite: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  neighborhood: string;
  fullAddress: string;
  entranceInstructions: string;
  phone: string;
  phoneHref: string;
  googleMapsUrl: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  hours: OpeningHoursEntry[];
}

export const BUSINESS_CONFIG = {
  name: "Triza’s Beauty Salon",
  shortName: "Triza’s",
  tagline: "Beauty, Refined. Confidence, Redefined.",
  description:
    "A luxury beauty and personal care destination in Jersey City, New Jersey, offering thoughtfully personalized hair, brow, skin, nail, waxing, and occasion styling services.",
  industry: "Beauty Salon, Hair Care, Skin Care & Personal Grooming",
  language: "en-US",
  currency: "USD",
  timeZone: "America/New_York",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://trizasbeautysalon.com",

  contact: {
    primaryPhone: "+1 (551) 209-0073",
    primaryPhoneHref: "tel:+15512090073",
    secondaryPhone: "+1 (551) 689-7001",
    secondaryPhoneHref: "tel:+15516897001",
    email: "hello@trizasbeautysalon.com",
    audience: "Women & Men",
  },

  booking: {
    squareSiteUrl: "https://trizas-beauty-salon.square.site/",
    ueniUrl: "https://trizas-beauty-salon.ueniweb.com/",
    googleBusinessProfileUrl: "https://maps.app.goo.gl/8rvCAekZCh65Rg72A",
    /** Set NEXT_PUBLIC_SQUARE_BOOKING_URL when an official Square Appointments widget/URL is confirmed */
    externalBookingUrl:
      process.env.NEXT_PUBLIC_SQUARE_BOOKING_URL ||
      "https://trizas-beauty-salon.square.site/",
  },

  announcement: {
    enabled: true,
    text: "Journal Square, Jersey City · Mon–Sat 10 AM – 8 PM · Personalized Hair, Brows, Skin & Nails",
    ctaLabel: "Book Now",
    ctaHref: "/book",
  },

  primaryLocation: {
    id: "jersey-city",
    name: "Triza’s Beauty Salon — Jersey City",
    status: "verified",
    street: "3000 John F. Kennedy Blvd",
    suite: "Third Floor, Suite 315 B",
    city: "Jersey City",
    state: "NJ",
    zip: "07306",
    country: "USA",
    neighborhood: "Journal Square",
    fullAddress: "3000 John F. Kennedy Blvd, Third Floor, Suite 315 B, Jersey City, NJ 07306",
    entranceInstructions:
      "Located on the Third Floor in Suite 315 B. Enter through the access behind the grocery shopping area.",
    phone: "+1 (551) 209-0073",
    phoneHref: "tel:+15512090073",
    googleMapsUrl: "https://maps.app.goo.gl/8rvCAekZCh65Rg72A",
    coordinates: {
      lat: 40.7351,
      lng: -74.0631,
    },
    hours: [
      { day: "Monday", shortDay: "Mon", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      { day: "Tuesday", shortDay: "Tue", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      { day: "Wednesday", shortDay: "Wed", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      { day: "Thursday", shortDay: "Thu", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      { day: "Friday", shortDay: "Fri", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      { day: "Saturday", shortDay: "Sat", hours: "10:00 AM – 8:00 PM", opens: "10:00", closes: "20:00" },
      {
        day: "Sunday",
        shortDay: "Sun",
        hours: "10:00 AM – 7:00 PM",
        opens: "10:00",
        closes: "19:00",
        note: "Hours may vary; please call ahead to confirm Sunday availability.",
      },
    ],
  } satisfies LocationConfig,

  secondaryLocationNote: {
    status: "unconfirmed" as const,
    address: "592 Main Avenue, Passaic, NJ 07055",
    phone: "+1 (973) 500-4567",
    note: "Previously advertised location; please contact our Jersey City salon to confirm Passaic branch availability.",
  },

  /** Add verified social URLs once confirmed by client */
  socials: [] as { label: string; href: string }[],
} as const;
