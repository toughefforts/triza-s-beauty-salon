import { checkDatabaseHealth, prisma } from "@/lib/db";

export interface PublicCatalogData {
  dbReady: boolean;
  publicBookingEnabled: boolean;
  timeZone: string;
  settings: {
    maxServicesPerBooking: number;
    holdDurationMinutes: number;
    cancellationPolicyText: string;
    hoursProvisional: boolean;
  } | null;
  categories: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
  }[];
  services: {
    id: string;
    categoryId: string;
    name: string;
    slug: string;
    description: string;
    imageUrl: string | null;
    priceCents: number | null;
    priceType: "FIXED" | "STARTING_AT" | "CONSULTATION";
    durationMinutes: number | null;
    prepBufferMinutes: number;
    cleanupBufferMinutes: number;
    onlineBookingEnabled: boolean;
    staffLinks: { staffId: string; customDurationMinutes: number | null }[];
  }[];
  staff: {
    id: string;
    name: string;
    title: string | null;
    bio: string | null;
    avatarUrl: string | null;
    services: { serviceId: string; customDurationMinutes: number | null }[];
  }[];
  error?: string;
}

const CACHE_TTL_MS = 30_000;

const globalForCatalog = globalThis as unknown as {
  bookingCatalogCache?: { data: PublicCatalogData; expiresAt: number };
};

export function invalidateCatalogCache() {
  globalForCatalog.bookingCatalogCache = undefined;
}

export async function getPublicBookingCatalog(): Promise<PublicCatalogData> {
  const cached = globalForCatalog.bookingCatalogCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return {
      dbReady: false,
      publicBookingEnabled: false,
      timeZone: "America/New_York",
      settings: null,
      categories: [],
      services: [],
      staff: [],
      error: "Online appointments are temporarily unavailable. Please call the salon.",
    };
  }

  const [business, categories, services, staff] = await Promise.all([
    prisma.business.findFirst({
      include: {
        settings: {
          select: {
            publicBookingEnabled: true,
            maxServicesPerBooking: true,
            holdDurationMinutes: true,
            cancellationPolicyText: true,
            hoursProvisional: true,
          },
        },
      },
    }),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, description: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.service.findMany({
      where: { isActive: true, isDraft: false },
      select: {
        id: true,
        categoryId: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        priceCents: true,
        priceType: true,
        durationMinutes: true,
        prepBufferMinutes: true,
        cleanupBufferMinutes: true,
        onlineBookingEnabled: true,
        staffLinks: { select: { staffId: true, customDurationMinutes: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.staff.findMany({
      where: { isActive: true, isApproved: true },
      select: {
        id: true,
        name: true,
        title: true,
        bio: true,
        avatarUrl: true,
        services: { select: { serviceId: true, customDurationMinutes: true } },
      },
      orderBy: { priorityOrder: "asc" },
    }),
  ]);

  const data: PublicCatalogData = {
    dbReady: true,
    publicBookingEnabled: business?.settings?.publicBookingEnabled ?? false,
    timeZone: business?.timeZone ?? "America/New_York",
    settings: business?.settings ?? null,
    categories,
    services,
    staff,
  };

  globalForCatalog.bookingCatalogCache = {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return data;
}
