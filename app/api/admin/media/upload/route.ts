import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageFormat(buf: Buffer): "jpeg" | "png" | "webp" | "avif" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") return "avif";
  return null;
}

function slugifyFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "salon-image";
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "CONTENT_MANAGER"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const titleInput = String(formData.get("title") ?? "").trim();
    const altInput = String(formData.get("altText") ?? "").trim();
    const categoryInput = String(formData.get("category") ?? "Services").trim() || "Services";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image must be between 1 byte and 5 MB." }, { status: 400 });
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(rawBuffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Invalid image file. Only JPEG, PNG, WebP, and AVIF images are permitted." },
        { status: 400 }
      );
    }

    const baseSlug = slugifyFilename(titleInput || file.name);
    const stamp = Date.now().toString(36);
    // Re-encode and strip metadata using sharp; reject malformed/spoofed image payloads
    let finalBuffer: Buffer;
    let width: number | null = null;
    let height: number | null = null;

    try {
      const sharpMod = await import("sharp");
      const sharp = sharpMod.default;
      const meta = await sharp(rawBuffer).metadata();
      width = meta.width ?? null;
      height = meta.height ?? null;
      finalBuffer = await sharp(rawBuffer)
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch {
      return NextResponse.json(
        { error: "Unable to process image file. Please upload a valid, uncorrupted image." },
        { status: 400 }
      );
    }

    const safeFilename = `${baseSlug}-${stamp}.webp`;
    const mimeType = "image/webp";
    const uploadsDir = path.resolve(process.cwd(), "public", "uploads", "media");
    fs.mkdirSync(uploadsDir, { recursive: true });
    const targetPath = path.resolve(uploadsDir, safeFilename);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      return NextResponse.json({ error: "Invalid upload path." }, { status: 400 });
    }
    fs.writeFileSync(targetPath, finalBuffer);

    const publicUrl = `/uploads/media/${safeFilename}`;
    const asset = await prisma.mediaAsset.create({
      data: {
        filename: safeFilename,
        url: publicUrl,
        title: titleInput || baseSlug.replace(/-/g, " "),
        altText: altInput || titleInput || "Triza's Beauty Salon treatment photography",
        category: categoryInput,
        mimeType,
        sizeBytes: finalBuffer.byteLength,
        width,
        height,
        isPublished: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "MEDIA_UPLOADED",
        entityType: "MediaAsset",
        entityId: asset.id,
        detailJson: JSON.stringify({ url: publicUrl, sizeBytes: finalBuffer.byteLength }),
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    console.error("Media upload error:", err);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "CONTENT_MANAGER"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing media id." }, { status: 400 });

  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return NextResponse.json({ error: "Media asset not found." }, { status: 404 });

  const [svcRefs, artRefs, seoRefs] = await Promise.all([
    prisma.service.count({ where: { imageUrl: asset.url } }),
    prisma.articleRecord.count({ where: { imageUrl: asset.url } }),
    prisma.seoSetting.count({ where: { ogImage: asset.url } }),
  ]);

  if (svcRefs + artRefs + seoRefs > 0) {
    return NextResponse.json(
      { error: "This image is currently referenced by active services, articles, or SEO settings." },
      { status: 409 }
    );
  }

  await prisma.mediaAsset.delete({ where: { id } });
  if (asset.url.startsWith("/uploads/media/")) {
    const uploadsDir = path.resolve(process.cwd(), "public", "uploads", "media");
    const filePath = path.resolve(process.cwd(), "public", asset.url.replace(/^\/+/, ""));
    if (filePath.startsWith(uploadsDir + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  return NextResponse.json({ ok: true });
}
