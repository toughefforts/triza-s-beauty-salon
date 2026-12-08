import { ServiceCategory, ServiceSlug } from "@/types/salon";

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    index: "01",
    slug: "hair-care",
    title: "Hair Care & Styling",
    shortTitle: "Hair Care",
    eyebrow: "CUT · COLOR · BLOWOUT · TREATMENT",
    heroHeadline: "Movement, shine, and a cut shaped around how you live.",
    summary:
      "Tailored women's and men's haircuts, dimensional hair coloring, signature blowouts, smoothing treatments, and restorative hair care.",
    editorialDescription:
      "Every hair appointment at Triza’s Beauty Salon begins with a thoughtful consultation. We look at your natural texture, daily routine, and long-term hair health to craft cuts, color, and finishes that grow out gracefully and feel effortless between visits.",
    idealFor: [
      "Guests seeking a fresh, face-framing layered haircut or precision trim",
      "Women and men looking for polished everyday or event-ready styling",
      "Clients wanting luminous hair color, gloss, or smooth blowout finishes",
      "Anyone looking to restore softness and manageability with targeted conditioning",
    ],
    whatToExpect: [
      "A one-on-one consultation covering hair history, texture, and styling goals",
      "Relaxing cleanse and conditioning tailored to your scalp and strand needs",
      "Precision cutting, color formulation, or smoothing technique performed with care",
      "Blow-dry finish and practical styling guidance you can recreate at home",
    ],
    preparation: [
      "Arrive with dry, detangled hair if you are coming in for a color consultation.",
      "Bring two or three reference photos that reflect the length, movement, or tone you love.",
      "Let your stylist know about any box dye, henna, or keratin treatments from the past 12 months.",
    ],
    aftercare: [
      "Use a sulfate-free, color-safe cleanser to preserve tone and natural moisture.",
      "Apply a heat protectant before thermal styling at home.",
      "Schedule maintenance trims every 6 to 10 weeks to keep ends clean and balanced.",
    ],
    image: "/images/services/hair/professional-hair-styling-jersey-city.webp",
    imageAlt: "Glossy brunette layered hair styling in warm natural light at Triza's Beauty Salon",
    treatments: [
      {
        id: "womens-haircut",
        name: "Women’s Haircut & Layered Styling",
        shortDescription:
          "Customized precision cut—from soft face-framing layers to classic bobs—finished with a smooth blow-dry.",
        priceLabel: "Contact for Pricing",
        consultationNote: "Final pricing may vary based on hair length, density, and finishing styling.",
        featured: true,
      },
      {
        id: "mens-haircut",
        name: "Men’s Haircut & Grooming",
        shortDescription:
          "Clean, tailored scissor and clipper work designed for natural growth patterns and effortless daily styling.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "signature-blowout",
        name: "Signature Blowout & Styling",
        shortDescription:
          "Voluminous, silky blowout or polished occasion waves crafted for lasting movement and shine.",
        priceLabel: "Contact for Pricing",
        consultationNote: "Additional time or product may apply for extra-long or thick hair.",
        featured: true,
      },
      {
        id: "hair-coloring",
        name: "Hair Coloring & Dimensional Gloss",
        shortDescription:
          "Custom single-process color, root touch-ups, or tonal glossing formulated for rich, natural-looking radiance.",
        priceLabel: "Request a Consultation",
        consultationNote: "Color services are quoted after assessing hair length, density, and color history.",
      },
      {
        id: "hair-straightening",
        name: "Hair Straightening & Smoothing",
        shortDescription:
          "Sleek, frizz-reducing straightening and smoothing treatments tailored to soften curl or tame humidity.",
        priceLabel: "Request a Consultation",
      },
      {
        id: "hair-treatments",
        name: "Restorative Hair Treatments",
        shortDescription:
          "Deep hydration and strengthening masks to replenish dry, color-treated, or heat-stressed strands.",
        priceLabel: "Contact for Pricing",
      },
    ],
    faqs: [
      {
        question: "Why does hair coloring require a consultation for pricing?",
        answer:
          "Hair length, density, previous color history, and the amount of product required vary from guest to guest. Confirming these details in person or by phone ensures you receive an accurate quote before your service begins.",
      },
      {
        question: "Do haircuts include a wash and blowout?",
        answer:
          "Please confirm your preferred wash and finishing option when booking. Additional charges may apply for extra-long hair or specialty heat styling.",
      },
    ],
    relatedSlugs: ["eyebrows-eyelashes", "makeup-styling", "facials-skin-care"],
    seoTitle: "Hair Care & Styling in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Women's and men's haircuts, blowouts, hair coloring, straightening, and restorative hair treatments at Triza’s Beauty Salon in Journal Square, Jersey City.",
  },
  {
    index: "02",
    slug: "eyebrows-eyelashes",
    title: "Eyebrows & Eyelashes",
    shortTitle: "Brows & Lashes",
    eyebrow: "THREADING · SHAPING · TINTING · LASHES",
    heroHeadline: "Clean, balanced framing that opens up your entire expression.",
    summary:
      "Precision eyebrow threading, custom brow shaping, tinting, and eyelash treatments designed around your natural bone structure.",
    editorialDescription:
      "Well-proportioned brows and softly defined lashes bring immediate polish even on bare-skin days. Our specialists map each arch to complement your eye shape, preserving natural fullness while creating crisp, clean definition.",
    idealFor: [
      "Guests seeking gentle, hair-by-hair precision with eyebrow threading",
      "Anyone growing out over-tweezed brows who wants a structured shaping plan",
      "Clients looking for effortless, low-maintenance brow tint or lash definition",
    ],
    whatToExpect: [
      "Brief brow mapping check to discuss your preferred arch and thickness",
      "Precise threading or shaping using clean, skin-conscious technique",
      "Optional brow tinting or eyelash service tailored to your natural coloring",
      "Soothing post-treatment calm to minimize redness",
    ],
    preparation: [
      "Avoid exfoliating acids or retinoids around the brow area for 48 hours before threading.",
      "Arrive with clean eye makeup if you are booking tinting or eyelash services.",
    ],
    aftercare: [
      "Avoid touching the freshly threaded area or applying heavy makeup for the rest of the day.",
      "Skip steam rooms or intense workouts for 24 hours if your skin tends to flush easily.",
    ],
    image: "/images/services/brows/eyebrow-threading-jersey-city-nj.webp",
    imageAlt: "Naturally shaped eyebrows and soft eyelashes in warm editorial lighting",
    treatments: [
      {
        id: "eyebrow-threading",
        name: "Eyebrow Threading",
        shortDescription:
          "Traditional, precise cotton-thread shaping that removes fine hairs cleanly without pulling delicate eyelid skin.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "eyebrow-shaping",
        name: "Custom Brow Shaping",
        shortDescription:
          "Thoughtful brow sculpting and trimming balanced to your natural facial symmetry and desired fullness.",
        priceLabel: "Contact for Pricing",
      },
      {
        id: "eyebrow-tinting",
        name: "Eyebrow Tinting",
        shortDescription:
          "Subtle, custom-blended tint to deepen sparse or light brow hairs for fuller, softer definition.",
        priceLabel: "Contact for Pricing",
      },
      {
        id: "eyelash-treatments",
        name: "Eyelash Treatments",
        shortDescription:
          "Personalized lash enhancements—please contact the salon to confirm currently available lash options.",
        priceLabel: "Request a Consultation",
        consultationNote: "Availability of specific lash techniques is confirmed upon booking.",
      },
    ],
    faqs: [
      {
        question: "Is eyebrow threading suitable for sensitive skin?",
        answer:
          "Threading uses only twisted cotton thread and no waxes or heat, making it a popular choice for guests with sensitive skin or those avoiding facial waxing.",
      },
      {
        question: "How often should I schedule eyebrow threading?",
        answer:
          "Most guests return every 3 to 4 weeks to maintain clean edges while preserving natural fullness.",
      },
    ],
    relatedSlugs: ["waxing-body-care", "facials-skin-care", "makeup-styling"],
    seoTitle: "Eyebrow Threading & Eyelash Services in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Precision eyebrow threading, brow shaping, tinting, and eyelash services near Journal Square in Jersey City, NJ at Triza’s Beauty Salon.",
  },
  {
    index: "03",
    slug: "facials-skin-care",
    title: "Facials & Skin Care",
    shortTitle: "Facials & Skin",
    eyebrow: "SPECIALIST FACIALS · PERSONALIZED SKIN CARE",
    heroHeadline: "Restorative skin rituals in a calm, unhurried setting.",
    summary:
      "Specialist facials and personalized beauty treatments designed to cleanse, hydrate, and refresh your complexion.",
    editorialDescription:
      "Our facial suite offers a quiet pause from the pace of Jersey City. Each facial is adjusted to how your skin feels that day—focusing on gentle cleansing, balanced hydration, and soothing massage so you leave feeling refreshed and radiant.",
    idealFor: [
      "Guests looking to refresh dull, dehydrated, or stressed skin",
      "Clients preparing for weddings, photos, or special celebrations",
      "Anyone wanting a calm, restorative self-care hour tailored to their skin type",
    ],
    whatToExpect: [
      "A pre-treatment conversation about your skin sensitivities, routine, and comfort preferences",
      "Gentle cleansing, steam or exfoliation as appropriate, and targeted mask care",
      "Relaxing facial, neck, and shoulder massage",
      "Finishing moisturizer and sun-conscious care recommendations",
    ],
    preparation: [
      "Pause active exfoliants, scrubs, or prescription retinoids 3 to 5 days prior unless advised otherwise.",
      "Inform your esthetician of any allergies, recent facial procedures, or sensitivities.",
    ],
    aftercare: [
      "Keep your evening routine simple and hydrating for the first 48 hours after your facial.",
      "Apply broad-spectrum SPF daily and avoid direct, prolonged sun exposure.",
    ],
    image: "/images/services/skincare/luxury-facial-skin-care.webp",
    imageAlt: "Calm luxury facial skincare treatment with warm ivory linen at Triza's Beauty Salon",
    treatments: [
      {
        id: "personalized-facial",
        name: "Personalized Signature Facial",
        shortDescription:
          "A customized cleansing, exfoliating, and hydrating ritual adapted to your skin’s daily needs.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "specialist-facial",
        name: "Specialist Skin Care Treatment",
        shortDescription:
          "Targeted facial care focused on deep pore refreshment, brightness, or calming moisture replenishment.",
        priceLabel: "Request a Consultation",
        consultationNote:
          "Salon facials are cosmetic personal care treatments and do not replace medical dermatology.",
      },
    ],
    faqs: [
      {
        question: "How do I know which facial to choose?",
        answer:
          "You do not need to decide alone—book a Personalized Signature Facial or call us beforehand, and your specialist will tailor the steps after discussing your skin goals.",
      },
      {
        question: "Are your facials suitable for men as well as women?",
        answer:
          "Yes. Triza’s Beauty Salon welcomes both women and men, and our facial treatments are customized to every guest.",
      },
    ],
    relatedSlugs: ["eyebrows-eyelashes", "waxing-body-care", "hair-care"],
    seoTitle: "Facials & Skin Care in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Personalized facials and specialist skin care treatments in Jersey City, NJ. Relax and refresh at Triza’s Beauty Salon near Journal Square.",
  },
  {
    index: "04",
    slug: "nail-care",
    title: "Nail Care",
    shortTitle: "Nail Care",
    eyebrow: "MANICURES · PEDICURES · GEL · EXTENSIONS",
    heroHeadline: "Polished hands and feet with clean, understated elegance.",
    summary:
      "Classic manicures, relaxing pedicures, long-wearing gel manicures, and tailored nail extensions.",
    editorialDescription:
      "From sheer, architectural nudes to classic deep espresso tones, our nail care services focus on neat cuticle work, balanced shaping, and lasting wear—so your hands and feet feel cared for long after you leave the chair.",
    idealFor: [
      "Guests seeking clean, natural-looking manicures and pedicures",
      "Professionals and travelers wanting chip-resistant gel polish",
      "Clients looking for added length and structure with nail extensions",
    ],
    whatToExpect: [
      "Gentle soak, meticulous cuticle care, and custom nail shaping",
      "Exfoliation and moisturizing massage for hands or feet",
      "Precision polish, gel application, or extension sculpting",
    ],
    preparation: [
      "Let us know when booking if you need old gel, dip, or acrylic removed prior to your service.",
      "Avoid clipping your nails too short before your appointment so your technician has room to shape.",
    ],
    aftercare: [
      "Apply cuticle oil daily to keep nail beds hydrated and prolong polish wear.",
      "Wear gloves when washing dishes or using household cleaners.",
    ],
    image: "/images/services/nails/manicure-pedicure-jersey-city.webp",
    imageAlt: "Elegant sheer nude almond manicure on warm ivory linen",
    treatments: [
      {
        id: "classic-manicure",
        name: "Classic Manicure",
        shortDescription:
          "Nail shaping, detailed cuticle grooming, soothing hand massage, and your choice of classic polish.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "classic-pedicure",
        name: "Spa Pedicure",
        shortDescription:
          "Warm foot soak, callus smoothing, cuticle care, relaxing lower-leg massage, and polish.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "gel-manicure",
        name: "Gel Manicure",
        shortDescription:
          "High-gloss, LED-cured gel color designed for weeks of smooth, chip-resistant wear.",
        priceLabel: "Contact for Pricing",
        consultationNote: "Soak-off removal may carry an additional fee if applied elsewhere.",
      },
      {
        id: "nail-extensions",
        name: "Nail Extensions",
        shortDescription:
          "Custom-shaped nail extensions crafted for balanced length, durability, and a refined silhouette.",
        priceLabel: "Request a Consultation",
      },
    ],
    faqs: [
      {
        question: "Do you offer gel removal before a new manicure?",
        answer:
          "Yes—please mention existing gel or extensions when booking so we can allocate enough time and confirm any removal fee.",
      },
    ],
    relatedSlugs: ["waxing-body-care", "hair-care", "makeup-styling"],
    seoTitle: "Manicure, Pedicure & Gel Nail Care in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Manicures, pedicures, gel nails, and nail extensions at Triza’s Beauty Salon in Jersey City, NJ. Book your nail appointment today.",
  },
  {
    index: "05",
    slug: "waxing-body-care",
    title: "Waxing & Body Care",
    shortTitle: "Waxing",
    eyebrow: "FACIAL WAXING · BODY WAXING · GROOMING",
    heroHeadline: "Smooth, comfortable grooming with gentle, hygienic care.",
    summary:
      "Thorough facial and body waxing services performed with attention to comfort, cleanliness, and calm skin.",
    editorialDescription:
      "We approach waxing with care, speed, and strict hygiene standards. Whether you are stopping in for quick upper-lip or brow cleanups or full-body waxing, our goal is a smooth result with minimal irritation.",
    idealFor: [
      "Guests seeking longer-lasting smoothness than shaving",
      "Facial grooming including upper lip, chin, or sideburns",
      "Body waxing for arms, legs, underarms, and personal grooming",
    ],
    whatToExpect: [
      "Skin preparation and temperature-checked wax application",
      "Efficient, gentle removal techniques to minimize discomfort",
      "Soothing post-wax lotion to calm the skin",
    ],
    preparation: [
      "Allow hair to grow to roughly 1/4 inch (about 2–3 weeks of growth) for cleanest results.",
      "Gently exfoliate the area 24 hours before your visit, and avoid heavy lotions on the day of waxing.",
    ],
    aftercare: [
      "Wear loose, breathable cotton clothing immediately following body waxing.",
      "Avoid hot baths, saunas, swimming, and direct sun for 24–48 hours.",
    ],
    image: "/images/services/waxing/waxing-body-care-jersey-city.webp",
    imageAlt: "Warm salon waxing still life with ceramic vessel and wooden spatula on cream linen",
    treatments: [
      {
        id: "facial-waxing",
        name: "Facial Waxing",
        shortDescription:
          "Targeted waxing for upper lip, chin, cheeks, or full face using gentle formulations.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "body-waxing",
        name: "Body Waxing",
        shortDescription:
          "Smooth, thorough waxing for arms, underarms, legs, and customized body areas.",
        priceLabel: "Contact for Pricing",
      },
    ],
    faqs: [
      {
        question: "Can I wax if I use retinol or acne treatments?",
        answer:
          "Retinoids and certain topical prescriptions thin the outer skin layer and make waxing unsafe. Please let us know before your appointment—threading is often a gentler alternative for brows and face.",
      },
    ],
    relatedSlugs: ["eyebrows-eyelashes", "facials-skin-care", "nail-care"],
    seoTitle: "Facial & Body Waxing in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Clean, comfortable facial waxing and body waxing services for women and men at Triza’s Beauty Salon in Jersey City, NJ.",
  },
  {
    index: "06",
    slug: "makeup-styling",
    title: "Makeup & Occasion Styling",
    shortTitle: "Makeup & Events",
    eyebrow: "OCCASION MAKEUP · EVENT STYLING · BRIDAL INQUIRIES",
    heroHeadline: "Luminous, camera-ready polish that still looks like you.",
    summary:
      "Soft-glam makeup, special-event hair and makeup styling, and personalized occasion consultations.",
    editorialDescription:
      "Whether you are attending a milestone celebration, engagement dinner, or family wedding, we design makeup and hair styling that enhances your natural features, wears comfortably for hours, and photographs beautifully without feeling heavy.",
    idealFor: [
      "Guests attending weddings, galas, graduations, or family celebrations",
      "Clients wanting polished hair and makeup coordinated in one visit",
      "Brides and bridal parties inquiring about customized packages",
    ],
    whatToExpect: [
      "Skin-prep and undertone matching for a seamless, natural finish",
      "Layered, long-wear makeup tailored to your lighting and outfit",
      "Optional coordinated blowout, updo, or soft waves",
    ],
    preparation: [
      "Cleanse and moisturize your skin thoroughly before arriving; arrive with a bare face if possible.",
      "Wear a button-down or wide-neck top so you can change without disturbing your hair or makeup.",
    ],
    aftercare: [
      "Keep blotting papers and your chosen lip shade in your evening bag for quick touch-ups.",
      "Remove makeup gently with a balm or micellar cleanser before bed.",
    ],
    image: "/images/services/makeup/professional-beauty-makeup.webp",
    imageAlt: "Sophisticated soft-glam occasion makeup editorial portrait in warm light",
    treatments: [
      {
        id: "occasion-makeup",
        name: "Occasion & Soft-Glam Makeup",
        shortDescription:
          "Refined, long-wearing makeup tailored to your features, skin tone, and event lighting.",
        priceLabel: "Contact for Pricing",
        featured: true,
      },
      {
        id: "event-hair-styling",
        name: "Special-Event Hair Styling",
        shortDescription:
          "Romantic updos, sleek chignons, or polished waves crafted to hold comfortably all evening.",
        priceLabel: "Contact for Pricing",
      },
      {
        id: "bridal-inquiries",
        name: "Bridal Beauty Consultations",
        shortDescription:
          "Customized bridal hair and makeup planning—please contact the salon to confirm availability and packages.",
        priceLabel: "Request a Consultation",
        consultationNote: "Bridal packages and trial sessions are arranged by direct consultation.",
      },
    ],
    faqs: [
      {
        question: "How far in advance should I book for a special event or bridal inquiry?",
        answer:
          "For weekend events, we recommend reaching out 2 to 4 weeks ahead; for bridal inquiries, please contact the salon directly as early as possible to confirm availability.",
      },
    ],
    relatedSlugs: ["hair-care", "eyebrows-eyelashes", "nail-care"],
    seoTitle: "Makeup & Occasion Styling in Jersey City, NJ | Triza’s Beauty Salon",
    seoDescription:
      "Soft-glam occasion makeup, special-event hair styling, and bridal consultations at Triza’s Beauty Salon in Jersey City, NJ.",
  },
];

export function getServiceBySlug(slug: string): ServiceCategory | undefined {
  return SERVICE_CATEGORIES.find((category) => category.slug === slug);
}

export function getRelatedServices(slugs: ServiceSlug[]): ServiceCategory[] {
  return slugs
    .map((slug) => getServiceBySlug(slug))
    .filter((item): item is ServiceCategory => Boolean(item));
}
