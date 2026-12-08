export type ServiceSlug =
  | "hair-care"
  | "eyebrows-eyelashes"
  | "facials-skin-care"
  | "nail-care"
  | "waxing-body-care"
  | "makeup-styling";

export interface TreatmentItem {
  id: string;
  name: string;
  shortDescription: string;
  priceLabel: string;
  durationLabel?: string;
  consultationNote?: string;
  featured?: boolean;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServiceCategory {
  index: string;
  slug: ServiceSlug;
  title: string;
  shortTitle: string;
  eyebrow: string;
  heroHeadline: string;
  summary: string;
  editorialDescription: string;
  idealFor: string[];
  whatToExpect: string[];
  preparation: string[];
  aftercare: string[];
  image: string;
  imageAlt: string;
  treatments: TreatmentItem[];
  faqs: ServiceFAQ[];
  relatedSlugs: ServiceSlug[];
  seoTitle: string;
  seoDescription: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  platform: string;
  rating: number;
  dateLabel: string;
  serviceCategory: string;
  quote: string;
}

export interface JournalArticle {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  author: string;
  publishedAt: string;
  readTime: string;
  image: string;
  imageAlt: string;
  relatedServiceSlug: ServiceSlug;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: ServiceSlug | "salon";
  categoryLabel: string;
  caption: string;
  image: string;
  imageAlt: string;
  aspect: "portrait" | "landscape" | "square";
}
