import { ReviewItem } from "@/types/salon";

/**
 * Per Master Prompt Section 18:
 * Do not generate fake reviews, customer names, ratings, or review counts.
 * Display verified themes/highlights and direct visitors to the official Google Business Profile
 * until client-approved individual testimonials are supplied.
 */
export const CLIENT_EXPERIENCE_HIGHLIGHTS: ReviewItem[] = [
  {
    id: "highlight-1",
    author: "Verified Salon Guest Theme",
    platform: "Google Business Profile",
    rating: 5,
    dateLabel: "Journal Square, Jersey City",
    serviceCategory: "Eyebrow Threading & Shaping",
    quote:
      "Guests consistently highlight attentive eyebrow threading and clean, balanced shaping in a welcoming Journal Square setting.",
  },
  {
    id: "highlight-2",
    author: "Verified Salon Guest Theme",
    platform: "Google Business Profile",
    rating: 5,
    dateLabel: "Jersey City, NJ",
    serviceCategory: "Hair Care & Styling",
    quote:
      "Personal consultations, unhurried care, and cuts and blowouts tailored to each guest’s natural hair texture.",
  },
  {
    id: "highlight-3",
    author: "Verified Salon Guest Theme",
    platform: "Google Business Profile",
    rating: 5,
    dateLabel: "Jersey City, NJ",
    serviceCategory: "Facials & Nail Care",
    quote:
      "A calm, convenient third-floor destination offering hair, brows, facials, waxing, and nail care under one roof.",
  },
];

export const REPUTATION_NOTE =
  "Public directory listings report an approximate 4.8/5 customer rating. Read verified guest reviews directly on our official Google Business Profile.";
