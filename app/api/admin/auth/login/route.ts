import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { createAdminSession, verifyPassword } from "@/lib/booking/auth";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});

const loginAttemptMap = new Map<string, number[]>();

export async function POST(request: Request) {
  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: "Database is unavailable. Please verify DATABASE_URL and PostgreSQL status." },
      { status: 503 }
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (loginAttemptMap.get(ip) ?? []).filter((ts) => now - ts < 15 * 60_000);
  if (recent.length >= 10) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user || !user.isActive) {
      loginAttemptMap.set(ip, [...recent, now]);
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > now) {
      return NextResponse.json(
        { error: "Account temporarily locked due to repeated failed attempts." },
        { status: 423 }
      );
    }

    const valid = verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      loginAttemptMap.set(ip, [...recent, now]);
      const nextFails = user.failedLogins + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins: nextFails,
          lockedUntil: nextFails >= 5 ? new Date(now + 15 * 60_000) : null,
        },
      });
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    await createAdminSession(user.id, ip, request.headers.get("user-agent") ?? undefined);

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ADMIN_LOGIN",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      },
    });

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch {
    return NextResponse.json({ error: "Authentication error." }, { status: 500 });
  }
}
