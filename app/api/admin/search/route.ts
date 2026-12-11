import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDatabaseHealth();
  if (!health.ok) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const canViewPII = ["OWNER", "ADMINISTRATOR", "RECEPTIONIST"].includes(user.role);
  const canViewContent = ["OWNER", "ADMINISTRATOR", "CONTENT_MANAGER"].includes(user.role);

  const [appointments, customers, services, staff, enquiries, articles] = await Promise.all([
    canViewPII
      ? prisma.appointment.findMany({
          where: {
            OR: [
              { publicRef: { contains: q, mode: "insensitive" } },
              { customer: { fullName: { contains: q, mode: "insensitive" } } },
            ],
          },
          select: {
            id: true,
            publicRef: true,
            status: true,
            startAt: true,
            customer: { select: { fullName: true } },
          },
          take: 5,
        })
      : Promise.resolve([]),
    canViewPII
      ? prisma.customer.findMany({
          where: {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, fullName: true, phone: true },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.service.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      select: { id: true, name: true, priceCents: true },
      take: 5,
    }),
    prisma.staff.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      select: { id: true, name: true, title: true },
      take: 5,
    }),
    canViewPII
      ? prisma.contactEnquiry.findMany({
          where: {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { subject: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, name: true, subject: true, status: true },
          take: 5,
        })
      : Promise.resolve([]),
    canViewContent
      ? prisma.articleRecord.findMany({
          where: { title: { contains: q, mode: "insensitive" } },
          select: { id: true, title: true, status: true },
          take: 5,
        })
      : Promise.resolve([]),
  ]);

  const results = [
    ...appointments.map((a) => ({
      type: "Appointment",
      id: a.id,
      title: `${a.publicRef} — ${a.customer.fullName}`,
      subtitle: a.status,
      tab: "appointments",
    })),
    ...customers.map((c) => ({
      type: "Customer",
      id: c.id,
      title: c.fullName,
      subtitle: c.phone,
      tab: "customers",
    })),
    ...services.map((s) => ({
      type: "Service",
      id: s.id,
      title: s.name,
      subtitle: s.priceCents !== null ? `$${(s.priceCents / 100).toFixed(2)}` : "Consultation",
      tab: "services",
    })),
    ...staff.map((st) => ({
      type: "Specialist",
      id: st.id,
      title: st.name,
      subtitle: st.title,
      tab: "staff",
    })),
    ...enquiries.map((e) => ({
      type: "Enquiry",
      id: e.id,
      title: `${e.name} — ${e.subject ?? "Enquiry"}`,
      subtitle: e.status,
      tab: "enquiries",
    })),
    ...articles.map((art) => ({
      type: "Article",
      id: art.id,
      title: art.title,
      subtitle: art.status,
      tab: "articles",
    })),
  ];

  return NextResponse.json({ results });
}
