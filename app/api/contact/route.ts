import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { emitAdminNotification } from "@/lib/booking/events";

const contactPayloadSchema = z.object({
  type: z.enum(["contact", "booking-request"]).default("contact"),
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(140),
  phone: z.string().trim().min(7, "Please enter a valid phone number.").max(30),
  category: z.string().trim().max(100).optional(),
  treatment: z.string().trim().max(140).optional(),
  preferredDate: z.string().trim().max(40).optional(),
  preferredTimeWindow: z.string().trim().max(60).optional(),
  message: z.string().trim().max(1500).optional(),
  website: z.string().max(0).optional(), // Honeypot field
});

// Simple in-memory rate limiter per IP (per serverless instance)
const requestLog = new Map<string, number[]>();

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const recent = (requestLog.get(ip) ?? []).filter((ts) => now - ts < 60_000);
    if (recent.length >= 6) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Please wait a moment or call the salon directly." },
        { status: 429 }
      );
    }
    requestLog.set(ip, [...recent, now]);

    const body = await request.json();
    const parsed = contactPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Please check the form fields and try again.",
        },
        { status: 400 }
      );
    }

    // If honeypot is triggered, silently return 200 without forwarding
    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ ok: true });
    }

    // Persist enquiry and generate admin notification when DB is available
    const health = await checkDatabaseHealth();
    if (health.ok) {
      const subjectParts = [parsed.data.category, parsed.data.treatment].filter(Boolean);
      const subject = subjectParts.length > 0 ? subjectParts.join(" — ") : "Website Enquiry";
      const messageBody = [
        parsed.data.message || "",
        parsed.data.preferredDate ? `Preferred Date: ${parsed.data.preferredDate}` : "",
        parsed.data.preferredTimeWindow ? `Preferred Window: ${parsed.data.preferredTimeWindow}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const enquiry = await prisma.contactEnquiry.create({
        data: {
          type: parsed.data.type,
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          phone: parsed.data.phone,
          subject,
          message: messageBody || subject,
          status: "NEW",
        },
      });

      const notif = await prisma.notification.create({
        data: {
          type: "NEW_ENQUIRY",
          category: "WEBSITE",
          priority: "NORMAL",
          title: `New Enquiry from ${parsed.data.name}`,
          message: `${subject} — ${parsed.data.phone}`,
          entityId: enquiry.id,
          actionUrl: "/admin?tab=enquiries",
        },
      });

      emitAdminNotification({
        id: notif.id,
        type: notif.type,
        category: notif.category,
        priority: notif.priority,
        title: notif.title,
        message: notif.message,
        actionUrl: notif.actionUrl,
      });
    }

    return NextResponse.json({
      ok: true,
      message:
        parsed.data.type === "booking-request"
          ? "Your appointment request has been received. Our Jersey City salon team will follow up to confirm your exact time."
          : "Thank you for your message. Our team will respond shortly.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to process your request right now. Please call the salon." },
      { status: 500 }
    );
  }
}
