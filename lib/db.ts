import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const HEALTH_TTL_MS = 5_000;

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  lastHealthyAt?: number;
};

function createPrismaClient(): PrismaClient {
  const connectionString =
    process.env.DATABASE_URL ?? "postgresql://localhost:5432/trizas_salon";
  const adapter = new PrismaPg({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function invalidateDatabaseHealth() {
  globalForPrisma.lastHealthyAt = undefined;
}

export async function checkDatabaseHealth(force = false): Promise<{ ok: boolean; error?: string }> {
  if (!process.env.DATABASE_URL) {
    return { ok: false, error: "DATABASE_URL is not configured." };
  }
  if (
    !force &&
    globalForPrisma.lastHealthyAt &&
    Date.now() - globalForPrisma.lastHealthyAt < HEALTH_TTL_MS
  ) {
    return { ok: true };
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    globalForPrisma.lastHealthyAt = Date.now();
    return { ok: true };
  } catch {
    // One automatic reconnect retry in case PostgreSQL restarted
    try {
      await prisma.$queryRaw`SELECT 1`;
      globalForPrisma.lastHealthyAt = Date.now();
      return { ok: true };
    } catch (retryErr) {
      globalForPrisma.lastHealthyAt = undefined;
      return {
        ok: false,
        error: retryErr instanceof Error ? retryErr.message : "Database connection failed.",
      };
    }
  }
}
