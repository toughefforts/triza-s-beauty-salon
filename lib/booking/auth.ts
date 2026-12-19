import crypto from "node:crypto";
import { cookies } from "next/headers";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";

const SESSION_COOKIE_NAME = "trizas_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [algo, salt, expectedHex] = storedHash.split(":");
  if (algo !== "scrypt" || !salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateHighEntropyToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

const globalForAuth = globalThis as unknown as {
  devSessionSecret?: string;
};

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  if (!globalForAuth.devSessionSecret) {
    globalForAuth.devSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.devSessionSecret;
}

export function hashToken(rawToken: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(rawToken).digest("hex");
}

export function generatePublicBookingRef(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `TBS-${code}`;
}

export async function createAdminSession(userId: string, ipAddress?: string, userAgent?: string) {
  const rawToken = generateHighEntropyToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getAuthenticatedUser(allowedRoles?: UserRole[]) {
  if (!process.env.DATABASE_URL) return null;

  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (!session || session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
      return null;
    }

    if (allowedRoles && !allowedRoles.includes(session.user.role)) {
      return null;
    }

    return session.user;
  } catch {
    return null;
  }
}
