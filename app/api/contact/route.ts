import { NextResponse } from "next/server";
import { z } from "zod";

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

    // In production, forward to Resend / SendGrid / SMTP using process.env.RESEND_API_KEY
    // Avoid logging PII in production logs.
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
