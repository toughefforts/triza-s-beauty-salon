import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { checkDatabaseHealth } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { StudioManagerClient } from "@/components/admin/StudioManagerClient";

export const metadata: Metadata = {
  title: "Triza’s Studio Manager",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return (
      <section className="py-20 bg-[#F9F6F0] min-h-[75vh]">
        <div className="editorial-container max-w-2xl">
          <div className="bg-white border border-[#DFD5CA] p-8 space-y-4">
            <p className="editorial-eyebrow text-[#C9974D]">Database Setup Required</p>
            <h1 className="font-serif text-3xl text-[#49260F]">Triza’s Studio Manager</h1>
            <p className="text-sm text-[#75675E] leading-relaxed">
              PostgreSQL is not currently connected. Configure <code className="px-1.5 py-0.5 bg-[#F9F6F0]">DATABASE_URL</code>,
              run Prisma migrations (<code className="px-1.5 py-0.5 bg-[#F9F6F0]">npx prisma migrate deploy</code>),
              seed initial salon configuration, and create an administrator account via{" "}
              <code className="px-1.5 py-0.5 bg-[#F9F6F0]">node scripts/create-admin.mjs</code>.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/admin/login");
  }

  return <StudioManagerClient user={user} />;
}
