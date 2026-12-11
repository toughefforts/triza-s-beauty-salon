import { NextResponse } from "next/server";
import { destroyAdminSession, getAuthenticatedUser } from "@/lib/booking/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const user = await getAuthenticatedUser();
  if (user && process.env.DATABASE_URL) {
    await prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: "ADMIN_LOGOUT",
          entityType: "User",
          entityId: user.id,
        },
      })
      .catch(() => {});
  }
  await destroyAdminSession();
  return NextResponse.json({ ok: true });
}
