import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      appointments: {
        orderBy: { startAt: "desc" },
        take: 10,
        select: {
          id: true,
          publicRef: true,
          status: true,
          startAt: true,
          totalPriceCents: true,
          items: { select: { serviceNameSnap: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ customers });
}

const patchCustomerSchema = z.object({
  id: z.string().min(1),
  preferences: z.string().max(1000).nullable().optional(),
  internalNote: z.string().max(2000).nullable().optional(),
});

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(["OWNER", "ADMINISTRATOR", "RECEPTIONIST"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  try {
    const body = await request.json();
    const parsed = patchCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
    }

    const customer = await prisma.customer.update({
      where: { id: parsed.data.id },
      data: {
        preferences: parsed.data.preferences,
        internalNote: parsed.data.internalNote,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CUSTOMER_UPDATED",
        entityType: "Customer",
        entityId: customer.id,
      },
    });

    return NextResponse.json({ customer });
  } catch (err) {
    console.error("Admin customers PATCH error:", err);
    return NextResponse.json({ error: "Unable to update customer." }, { status: 500 });
  }
}
