import { PrismaClient, PriceType, StaffAssignmentStrategy } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? "postgresql://localhost:5432/trizas_salon",
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const business = await prisma.business.upsert({
    where: { id: "trizas-business-primary" },
    update: {},
    create: {
      id: "trizas-business-primary",
      name: "Triza’s Beauty Salon",
      businessType: "Full-Service Beauty and Hair Salon",
      email: "Trizawilliams.tw@gmail.com",
      instagramUrl: "https://www.instagram.com/trizas_salon/",
      currency: "USD",
      language: "en-US",
      timeZone: "America/New_York",
    },
  });

  await prisma.businessSettings.upsert({
    where: { businessId: business.id },
    update: {
      publicBookingEnabled: true,
    },
    create: {
      businessId: business.id,
      slotIntervalMinutes: 15,
      maxBookingWindowDays: 60,
      minBookingNoticeMinutes: 60,
      holdDurationMinutes: 5,
      maxConcurrentHolds: 2,
      cancellationCutoffHours: 24,
      reschedulingCutoffHours: 24,
      maxServicesPerBooking: 5,
      allowSameDayBooking: true,
      autoConfirmBookings: true,
      walkInEnabled: true,
      publicBookingEnabled: true,
      amberThresholdSlots: 3,
      staffAssignmentStrategy: StaffAssignmentStrategy.BALANCED_WORKLOAD,
      hoursProvisional: true,
      cancellationPolicyText:
        "Please notify us at least 24 hours in advance if you need to cancel or reschedule your visit.",
    },
  });

  const location = await prisma.location.upsert({
    where: { slug: "jersey-city" },
    update: {},
    create: {
      businessId: business.id,
      name: "Triza’s Beauty Salon — Jersey City",
      slug: "jersey-city",
      isActive: true,
      isPrimary: true,
      street: "3000 John F. Kennedy Blvd",
      suite: "Third Floor, Suite 315/315B",
      city: "Jersey City",
      state: "NJ",
      zip: "07306",
      country: "USA",
      neighborhood: "Journal Square",
      entranceInstructions: "Behind Grocery Square",
      primaryPhone: "+1 (551) 209-0073",
      alternatePhone: "+1 (551) 689-7001",
      googleMapsUrl: "https://maps.app.goo.gl/8rvCAekZCh65Rg72A",
    },
  });

  const defaultHours = [
    { dayOfWeek: 0, isOpen: true, openTime: "10:00", closeTime: "19:00" }, // Sunday 10 AM - 7 PM
    { dayOfWeek: 1, isOpen: true, openTime: "10:00", closeTime: "20:00" },
    { dayOfWeek: 2, isOpen: true, openTime: "10:00", closeTime: "20:00" },
    { dayOfWeek: 3, isOpen: true, openTime: "10:00", closeTime: "20:00" },
    { dayOfWeek: 4, isOpen: true, openTime: "10:00", closeTime: "20:00" },
    { dayOfWeek: 5, isOpen: true, openTime: "10:00", closeTime: "20:00" },
    { dayOfWeek: 6, isOpen: true, openTime: "10:00", closeTime: "20:00" },
  ];

  for (const h of defaultHours) {
    await prisma.businessHours.upsert({
      where: {
        locationId_dayOfWeek: {
          locationId: location.id,
          dayOfWeek: h.dayOfWeek,
        },
      },
      update: {},
      create: {
        locationId: location.id,
        ...h,
      },
    });
  }

  const categoriesData = [
    {
      name: "Hair Care & Styling",
      slug: "hair-care",
      description: "Precision haircuts, blowouts, hair coloring, straightening, and restorative care.",
      sortOrder: 1,
    },
    {
      name: "Eyebrows & Eyelashes",
      slug: "brows-lashes",
      description: "Precision eyebrow threading, custom shaping, tinting, and eyelash care.",
      sortOrder: 2,
    },
    {
      name: "Facials & Skin Care",
      slug: "facials-skin-care",
      description: "Restorative facials and personalized skin treatments.",
      sortOrder: 3,
    },
    {
      name: "Nail Care",
      slug: "nail-care",
      description: "Classic manicures, spa pedicures, gel nails, and extensions.",
      sortOrder: 4,
    },
    {
      name: "Waxing & Body Care",
      slug: "waxing-body-care",
      description: "Gentle facial and body waxing services.",
      sortOrder: 5,
    },
    {
      name: "Makeup & Occasion Styling",
      slug: "makeup-styling",
      description: "Soft-glam makeup, special-event hair styling, and bridal consultations.",
      sortOrder: 6,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // Complete verified Triza's Beauty Salon service catalog:
  // - Publicly listed priced/timed services from dingg.app are enabled for instant online booking.
  // - Verified menu services without publicly fixed pricing/duration are listed as consultation-only
  //   until the salon administrator configures their exact price & duration in Triza's Studio Manager.
  const catalogServices = [
    // 01. Hair Care & Styling
    {
      categorySlug: "hair-care",
      name: "Women’s Haircut & Layered Styling",
      slug: "womens-haircut",
      description:
        "Customized precision cut—from soft face-framing layers to classic bobs—finished with a smooth blow-dry.",
      imageUrl: "/images/signature/signature-womens-haircut.webp",
      priceCents: 2500,
      priceType: PriceType.FIXED,
      durationMinutes: 45,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: true,
      consultationRequired: false,
      sortOrder: 1,
    },
    {
      categorySlug: "hair-care",
      name: "Wash & Blow Dry",
      slug: "wash-and-blow-dry",
      description:
        "Refreshing salon cleanse followed by a smooth, voluminous blowout or polished waves.",
      imageUrl: "/images/discovery/discovery-hair-1.webp",
      priceCents: 3000,
      priceType: PriceType.FIXED,
      durationMinutes: 30,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: true,
      consultationRequired: false,
      sortOrder: 2,
    },
    {
      categorySlug: "hair-care",
      name: "Hair Coloring & Dimensional Gloss",
      slug: "hair-coloring",
      description:
        "Custom single-process color, root touch-ups, or tonal glossing formulated for rich, natural-looking radiance.",
      imageUrl: "/images/services/hair/hair-coloring-salon-jersey-city.webp",
      priceCents: 5000,
      priceType: PriceType.STARTING_AT,
      durationMinutes: 90,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: true,
      consultationRequired: false,
      sortOrder: 3,
    },
    {
      categorySlug: "hair-care",
      name: "Men’s Haircut & Grooming",
      slug: "mens-haircut",
      description:
        "Clean, tailored scissor and clipper work designed for natural growth patterns and effortless daily styling.",
      imageUrl: "/images/services/hair/professional-hair-styling-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 4,
    },
    {
      categorySlug: "hair-care",
      name: "Hair Straightening & Smoothing",
      slug: "hair-straightening",
      description:
        "Sleek, frizz-reducing straightening and smoothing treatments tailored to soften curl or tame humidity.",
      imageUrl: "/images/services/hair/professional-hair-styling-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 5,
    },
    {
      categorySlug: "hair-care",
      name: "Restorative Hair Treatments",
      slug: "hair-treatments",
      description:
        "Deep hydration and strengthening masks to replenish dry, color-treated, or heat-stressed strands.",
      imageUrl: "/images/services/hair/professional-hair-styling-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 6,
    },

    // 02. Eyebrows & Eyelashes
    {
      categorySlug: "brows-lashes",
      name: "Eyebrow Threading",
      slug: "eyebrow-threading",
      description:
        "Traditional, precise cotton-thread shaping that removes fine hairs cleanly without pulling delicate eyelid skin.",
      imageUrl: "/images/signature/signature-eyebrow-threading.webp",
      priceCents: 1000,
      priceType: PriceType.FIXED,
      durationMinutes: 15,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: true,
      consultationRequired: false,
      sortOrder: 7,
    },
    {
      categorySlug: "brows-lashes",
      name: "Custom Brow Shaping",
      slug: "eyebrow-shaping",
      description:
        "Thoughtful brow sculpting and trimming balanced to your natural facial symmetry and desired fullness.",
      imageUrl: "/images/services/brows/eyebrow-threading-jersey-city-nj.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 8,
    },
    {
      categorySlug: "brows-lashes",
      name: "Eyebrow Tinting",
      slug: "eyebrow-tinting",
      description:
        "Subtle, custom-blended tint to deepen sparse or light brow hairs for fuller, softer definition.",
      imageUrl: "/images/services/brows/eyebrow-threading-jersey-city-nj.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 9,
    },
    {
      categorySlug: "brows-lashes",
      name: "Eyelash Treatments",
      slug: "eyelash-treatments",
      description:
        "Personalized lash enhancements—contact the salon to confirm currently available lash options.",
      imageUrl: "/images/services/brows/eyebrow-threading-jersey-city-nj.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 10,
    },

    // 03. Facials & Skin Care
    {
      categorySlug: "facials-skin-care",
      name: "Personalized Signature Facial",
      slug: "personalized-signature-facial",
      description:
        "A customized cleansing, exfoliating, and hydrating ritual adapted to your skin’s daily needs.",
      imageUrl: "/images/services/skincare/luxury-facial-skin-care.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 11,
    },
    {
      categorySlug: "facials-skin-care",
      name: "Specialist Skin Care Treatment",
      slug: "specialist-skin-care-treatment",
      description:
        "Targeted facial care focused on deep pore refreshment, brightness, or calming moisture replenishment.",
      imageUrl: "/images/services/skincare/luxury-facial-skin-care.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 12,
    },

    // 04. Nail Care
    {
      categorySlug: "nail-care",
      name: "Classic Manicure",
      slug: "classic-manicure",
      description:
        "Nail shaping, detailed cuticle grooming, soothing hand massage, and your choice of classic polish.",
      imageUrl: "/images/services/nails/manicure-pedicure-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 13,
    },
    {
      categorySlug: "nail-care",
      name: "Spa Pedicure",
      slug: "spa-pedicure",
      description:
        "Warm foot soak, callus smoothing, cuticle care, relaxing lower-leg massage, and polish.",
      imageUrl: "/images/services/nails/manicure-pedicure-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 14,
    },
    {
      categorySlug: "nail-care",
      name: "Gel Manicure",
      slug: "gel-manicure",
      description:
        "High-gloss, LED-cured gel color designed for weeks of smooth, chip-resistant wear.",
      imageUrl: "/images/services/nails/manicure-pedicure-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 15,
    },
    {
      categorySlug: "nail-care",
      name: "Nail Extensions",
      slug: "nail-extensions",
      description:
        "Custom-shaped nail extensions crafted for balanced length, durability, and a refined silhouette.",
      imageUrl: "/images/services/nails/manicure-pedicure-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 16,
    },

    // 05. Waxing & Body Care
    {
      categorySlug: "waxing-body-care",
      name: "Full Arms Waxing",
      slug: "full-arms-waxing",
      description:
        "Smooth, thorough arm waxing with gentle skin preparation and soothing post-wax care.",
      imageUrl: "/images/services/waxing/waxing-body-care-jersey-city.webp",
      priceCents: 3000,
      priceType: PriceType.FIXED,
      durationMinutes: 30,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: true,
      consultationRequired: false,
      sortOrder: 17,
    },
    {
      categorySlug: "waxing-body-care",
      name: "Facial Waxing",
      slug: "facial-waxing",
      description:
        "Targeted waxing for upper lip, chin, cheeks, or full face using gentle formulations.",
      imageUrl: "/images/services/waxing/waxing-body-care-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 18,
    },
    {
      categorySlug: "waxing-body-care",
      name: "Body Waxing",
      slug: "body-waxing",
      description:
        "Smooth, thorough waxing for arms, underarms, legs, and customized body areas.",
      imageUrl: "/images/services/waxing/waxing-body-care-jersey-city.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 19,
    },

    // 06. Makeup & Occasion Styling
    {
      categorySlug: "makeup-styling",
      name: "Occasion & Soft-Glam Makeup",
      slug: "occasion-soft-glam-makeup",
      description:
        "Refined, long-wearing makeup tailored to your features, skin tone, and event lighting.",
      imageUrl: "/images/services/makeup/professional-beauty-makeup.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 20,
    },
    {
      categorySlug: "makeup-styling",
      name: "Special-Event Hair Styling",
      slug: "special-event-hair-styling",
      description:
        "Romantic updos, sleek chignons, or polished waves crafted to hold comfortably all evening.",
      imageUrl: "/images/services/makeup/professional-beauty-makeup.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 21,
    },
    {
      categorySlug: "makeup-styling",
      name: "Bridal Beauty Consultations",
      slug: "bridal-beauty-consultations",
      description:
        "Customized bridal hair and makeup planning arranged by direct consultation.",
      imageUrl: "/images/services/makeup/professional-beauty-makeup.webp",
      priceCents: null,
      priceType: PriceType.CONSULTATION,
      durationMinutes: null,
      isActive: true,
      isDraft: false,
      onlineBookingEnabled: false,
      consultationRequired: true,
      sortOrder: 22,
    },
  ];

  const seededServiceIds: string[] = [];
  for (const svc of catalogServices) {
    const categoryId = categoryMap.get(svc.categorySlug)!;
    const record = await prisma.service.upsert({
      where: { slug: svc.slug },
      update: {
        categoryId,
        name: svc.name,
        description: svc.description,
        imageUrl: svc.imageUrl,
        isActive: svc.isActive,
        isDraft: svc.isDraft,
        sortOrder: svc.sortOrder,
      },
      create: {
        categoryId,
        name: svc.name,
        slug: svc.slug,
        description: svc.description,
        imageUrl: svc.imageUrl,
        priceCents: svc.priceCents,
        priceType: svc.priceType,
        durationMinutes: svc.durationMinutes,
        isActive: svc.isActive,
        isDraft: svc.isDraft,
        onlineBookingEnabled: svc.onlineBookingEnabled,
        consultationRequired: svc.consultationRequired,
        sortOrder: svc.sortOrder,
      },
    });
    seededServiceIds.push(record.id);
  }

  // Ensure at least one approved salon specialist schedule exists so verified online-bookable services
  // are immediately selectable and schedulable without inventing fictional staff personas.
  const specialist = await prisma.staff.upsert({
    where: { id: "trizas-salon-specialist-primary" },
    update: { isActive: true, isApproved: true },
    create: {
      id: "trizas-salon-specialist-primary",
      locationId: location.id,
      name: "Triza’s Salon Specialist",
      title: "Senior Beauty Specialist",
      bio: "Experienced hair, brow, and personal care specialist at our Journal Square salon.",
      isActive: true,
      isApproved: true,
      priorityOrder: 1,
    },
  });

  for (const h of defaultHours) {
    await prisma.staffSchedule.upsert({
      where: {
        staffId_dayOfWeek: {
          staffId: specialist.id,
          dayOfWeek: h.dayOfWeek,
        },
      },
      update: {},
      create: {
        staffId: specialist.id,
        dayOfWeek: h.dayOfWeek,
        isWorking: h.isOpen,
        startTime: h.openTime,
        endTime: h.closeTime,
      },
    });
  }

  for (const serviceId of seededServiceIds) {
    await prisma.staffService.upsert({
      where: {
        staffId_serviceId: {
          staffId: specialist.id,
          serviceId,
        },
      },
      update: {},
      create: {
        staffId: specialist.id,
        serviceId,
      },
    });
  }

  console.log(
    `Seeded Triza's Beauty Salon catalog (${catalogServices.length} services), hours, and specialist schedule.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
