import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { emitAdminNotification } from "@/lib/booking/events";

function sanitizeArticleHtml(html: string): string {
  // Strip script/iframe/object/embed tags and inline event handlers to prevent stored XSS
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?(iframe|object|embed|form|meta|link|style)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "CONTENT_MANAGER", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const mod = new URL(request.url).searchParams.get("module") ?? "all";

  if (mod === "enquiries") {
    const enquiries = await prisma.contactEnquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ enquiries });
  }

  const [blocks, media, articles, reviews, enquiries, promotions, seo] = await Promise.all([
    prisma.siteContentBlock.findMany({
      include: { revisions: { orderBy: { version: "desc" }, take: 5 } },
      orderBy: { sectionKey: "asc" },
    }),
    prisma.mediaAsset.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 100 }),
    prisma.articleRecord.findMany({ orderBy: { updatedAt: "desc" }, take: 100 }),
    prisma.reviewRecord.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 100 }),
    ["OWNER", "ADMINISTRATOR", "RECEPTIONIST"].includes(user.role)
      ? prisma.contactEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 })
      : Promise.resolve([]),
    prisma.promotion.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.seoSetting.findMany({ orderBy: { path: "asc" } }),
  ]);

  return NextResponse.json({
    blocks,
    media,
    articles,
    reviews,
    enquiries,
    promotions,
    seo,
  });
}

const cmsMutationSchema = z.discriminatedUnion("module", [
  z.object({
    module: z.literal("content"),
    sectionKey: z.string().trim().min(2).max(60),
    title: z.string().trim().min(2).max(160),
    contentJson: z.string().min(2),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  }),
  z.object({
    module: z.literal("media"),
    id: z.string().optional(),
    filename: z.string().trim().min(1).max(160),
    url: z.string().trim().min(1).max(400),
    title: z.string().trim().min(1).max(160),
    altText: z.string().trim().min(1).max(300),
    caption: z.string().max(400).nullable().optional(),
    category: z.string().trim().default("Gallery"),
    isFeatured: z.boolean().default(false),
    isPublished: z.boolean().default(true),
  }),
  z.object({
    module: z.literal("article"),
    id: z.string().optional(),
    slug: z.string().trim().min(2).max(160),
    title: z.string().trim().min(2).max(200),
    excerpt: z.string().trim().min(5).max(500),
    contentHtml: z.string().min(10),
    category: z.string().trim().default("Hair Care"),
    tags: z.string().nullable().optional(),
    imageUrl: z.string().nullable().optional(),
    authorName: z.string().trim().default("Triza’s Editorial Team"),
    status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
    scheduledFor: z.string().nullable().optional(),
    seoTitle: z.string().nullable().optional(),
    seoDesc: z.string().nullable().optional(),
  }),
  z.object({
    module: z.literal("review"),
    id: z.string().optional(),
    authorName: z.string().trim().min(2).max(120),
    source: z.enum(["FIRST_PARTY", "GOOGLE", "VERIFIED_CLIENT"]).default("FIRST_PARTY"),
    rating: z.number().int().min(1).max(5).default(5),
    quote: z.string().trim().min(5).max(1500),
    serviceName: z.string().nullable().optional(),
    isVerified: z.boolean().default(true),
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    adminReply: z.string().nullable().optional(),
  }),
  z.object({
    module: z.literal("enquiry"),
    id: z.string().min(1),
    status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "ARCHIVED"]),
    internalNote: z.string().max(2000).nullable().optional(),
  }),
  z.object({
    module: z.literal("promotion"),
    id: z.string().optional(),
    code: z.string().trim().min(2).max(40).toUpperCase(),
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().min(2).max(500),
    discountType: z.enum(["PERCENT", "FIXED_CENTS"]),
    discountValue: z.number().int().min(1),
    minSpendCents: z.number().int().min(0).default(0),
    maxRedemptions: z.number().int().min(1).nullable().optional(),
    isActive: z.boolean().default(true),
  }),
  z.object({
    module: z.literal("seo"),
    path: z.string().trim().min(1).max(160),
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().min(5).max(320),
    ogTitle: z.string().nullable().optional(),
    ogDesc: z.string().nullable().optional(),
    canonicalUrl: z.string().nullable().optional(),
    noIndex: z.boolean().default(false),
  }),
]);

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "CONTENT_MANAGER", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = cmsMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CMS payload", issues: parsed.error.issues }, { status: 400 });
    }

    const d = parsed.data;

    if (d.module === "enquiry") {
      if (!["OWNER", "ADMINISTRATOR", "RECEPTIONIST"].includes(user.role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const enquiry = await prisma.contactEnquiry.update({
        where: { id: d.id },
        data: { status: d.status, internalNote: d.internalNote ?? undefined },
      });
      return NextResponse.json({ enquiry });
    }

    if (d.module === "promotion" && !["OWNER", "ADMINISTRATOR"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (d.module === "content") {
      const existing = await prisma.siteContentBlock.findUnique({
        where: { sectionKey: d.sectionKey },
      });
      const nextVer = (existing?.version ?? 0) + 1;
      const block = await prisma.siteContentBlock.upsert({
        where: { sectionKey: d.sectionKey },
        create: {
          sectionKey: d.sectionKey,
          title: d.title,
          contentJson: d.contentJson,
          status: d.status,
          version: 1,
          updatedBy: user.id,
          revisions: {
            create: { version: 1, contentJson: d.contentJson, changedBy: user.id },
          },
        },
        update: {
          title: d.title,
          contentJson: d.contentJson,
          status: d.status,
          version: nextVer,
          updatedBy: user.id,
          revisions: {
            create: { version: nextVer, contentJson: d.contentJson, changedBy: user.id },
          },
        },
      });
      await prisma.notification.create({
        data: {
          type: "CONTENT_UPDATED",
          category: "WEBSITE",
          title: `Content Updated: ${d.title}`,
          message: `${user.name} updated ${d.sectionKey} (${d.status}).`,
          entityId: block.id,
          actionUrl: "/admin?tab=cms",
        },
      });
      emitAdminNotification({
        type: "CONTENT_UPDATED",
        category: "WEBSITE",
        title: `Content Updated: ${d.title}`,
        message: `${user.name} updated ${d.sectionKey}.`,
      });
      return NextResponse.json({ block });
    }

    if (d.module === "media") {
      const asset = d.id
        ? await prisma.mediaAsset.update({
            where: { id: d.id },
            data: {
              title: d.title,
              altText: d.altText,
              caption: d.caption ?? null,
              category: d.category,
              isFeatured: d.isFeatured,
              isPublished: d.isPublished,
            },
          })
        : await prisma.mediaAsset.create({
            data: {
              filename: d.filename,
              url: d.url,
              title: d.title,
              altText: d.altText,
              caption: d.caption ?? null,
              category: d.category,
              isFeatured: d.isFeatured,
              isPublished: d.isPublished,
            },
          });
      return NextResponse.json({ asset });
    }

    if (d.module === "article") {
      const cleanHtml = sanitizeArticleHtml(d.contentHtml);
      const publishedAt = d.status === "PUBLISHED" ? new Date() : null;
      const article = d.id
        ? await prisma.articleRecord.update({
            where: { id: d.id },
            data: {
              slug: d.slug,
              title: d.title,
              excerpt: d.excerpt,
              contentHtml: cleanHtml,
              category: d.category,
              tags: d.tags ?? null,
              imageUrl: d.imageUrl ?? null,
              authorName: d.authorName,
              status: d.status,
              publishedAt,
              scheduledFor: d.scheduledFor ? new Date(d.scheduledFor) : null,
              seoTitle: d.seoTitle ?? null,
              seoDesc: d.seoDesc ?? null,
            },
          })
        : await prisma.articleRecord.create({
            data: {
              slug: d.slug,
              title: d.title,
              excerpt: d.excerpt,
              contentHtml: cleanHtml,
              category: d.category,
              tags: d.tags ?? null,
              imageUrl: d.imageUrl ?? null,
              authorName: d.authorName,
              status: d.status,
              publishedAt,
              scheduledFor: d.scheduledFor ? new Date(d.scheduledFor) : null,
              seoTitle: d.seoTitle ?? null,
              seoDesc: d.seoDesc ?? null,
            },
          });
      return NextResponse.json({ article });
    }

    if (d.module === "review") {
      const review = d.id
        ? await prisma.reviewRecord.update({
            where: { id: d.id },
            data: {
              authorName: d.authorName,
              source: d.source,
              rating: d.rating,
              quote: d.quote,
              serviceName: d.serviceName ?? null,
              isVerified: d.isVerified,
              isPublished: d.isPublished,
              isFeatured: d.isFeatured,
              adminReply: d.adminReply ?? null,
            },
          })
        : await prisma.reviewRecord.create({
            data: {
              authorName: d.authorName,
              source: d.source,
              rating: d.rating,
              quote: d.quote,
              serviceName: d.serviceName ?? null,
              isVerified: d.isVerified,
              isPublished: d.isPublished,
              isFeatured: d.isFeatured,
              adminReply: d.adminReply ?? null,
            },
          });
      return NextResponse.json({ review });
    }

    if (d.module === "promotion") {
      const promo = d.id
        ? await prisma.promotion.update({
            where: { id: d.id },
            data: {
              code: d.code,
              title: d.title,
              description: d.description,
              discountType: d.discountType,
              discountValue: d.discountValue,
              minSpendCents: d.minSpendCents,
              maxRedemptions: d.maxRedemptions ?? null,
              isActive: d.isActive,
            },
          })
        : await prisma.promotion.create({
            data: {
              code: d.code,
              title: d.title,
              description: d.description,
              discountType: d.discountType,
              discountValue: d.discountValue,
              minSpendCents: d.minSpendCents,
              maxRedemptions: d.maxRedemptions ?? null,
              isActive: d.isActive,
            },
          });
      return NextResponse.json({ promotion: promo });
    }

    if (d.module === "seo") {
      const seo = await prisma.seoSetting.upsert({
        where: { path: d.path },
        create: {
          path: d.path,
          title: d.title,
          description: d.description,
          ogTitle: d.ogTitle ?? null,
          ogDesc: d.ogDesc ?? null,
          canonicalUrl: d.canonicalUrl ?? null,
          noIndex: d.noIndex,
        },
        update: {
          title: d.title,
          description: d.description,
          ogTitle: d.ogTitle ?? null,
          ogDesc: d.ogDesc ?? null,
          canonicalUrl: d.canonicalUrl ?? null,
          noIndex: d.noIndex,
        },
      });
      return NextResponse.json({ seo });
    }

    return NextResponse.json({ error: "Unsupported module." }, { status: 400 });
  } catch (err) {
    console.error("Admin CMS POST error:", err);
    return NextResponse.json({ error: "Unable to save CMS update." }, { status: 500 });
  }
}
