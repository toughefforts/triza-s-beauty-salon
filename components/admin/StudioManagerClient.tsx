"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  Users,
  Scissors,
  BarChart3,
} from "lucide-react";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface OverviewPayload {
  metrics: {
    todayCount: number;
    upcomingCount: number;
    completedCount: number;
    cancelledCount: number;
    noShowCount: number;
    waitlistCount: number;
    estimatedRevenueCents: number;
    collectedRevenueCents: number;
  };
  topServices: { name: string; count: number }[];
  notifications: { id: string; title: string; message: string; createdAt: string; isRead: boolean }[];
}

interface AppointmentRow {
  id: string;
  publicRef: string;
  status: string;
  source: string;
  startAt: string;
  endAt: string;
  totalDurationMinutes: number;
  totalPriceCents: number;
  customer: { fullName: string; phone: string; email: string };
  items: { id: string; serviceNameSnap: string; staff?: { name: string } | null }[];
  payments: { id: string; status: string; method: string }[];
}

interface CategoryWithServices {
  id: string;
  name: string;
  slug: string;
  services: {
    id: string;
    name: string;
    priceCents: number | null;
    durationMinutes: number | null;
    isActive: boolean;
    isDraft: boolean;
    onlineBookingEnabled: boolean;
  }[];
}

interface StaffMember {
  id: string;
  name: string;
  title: string | null;
  isActive: boolean;
  isApproved: boolean;
}

interface CustomerRow {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  preferences: string | null;
  internalNote: string | null;
  noShowCount: number;
  cancelCount: number;
}

interface SettingsPayload {
  settings: {
    slotIntervalMinutes: number;
    maxBookingWindowDays: number;
    minBookingNoticeMinutes: number;
    holdDurationMinutes: number;
    cancellationCutoffHours: number;
    reschedulingCutoffHours: number;
    publicBookingEnabled: boolean;
    autoConfirmBookings: boolean;
    cancellationPolicyText: string;
  } | null;
  hours: { dayOfWeek: number; isOpen: boolean; openTime: string; closeTime: string }[];
  holidays: { id: string; name: string; date: string; isClosed: boolean }[];
  resources: { id: string; name: string; type: string; capacity: number; isActive: boolean }[];
}

type TabKey = "overview" | "appointments" | "services" | "staff" | "customers" | "settings";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function StudioManagerClient({ user }: { user: AdminUser }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [categories, setCategories] = useState<CategoryWithServices[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [settingsData, setSettingsData] = useState<SettingsPayload | null>(null);

  const [apptSearch, setApptSearch] = useState("");
  const [apptStatusFilter, setApptStatusFilter] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  // Walk-in form
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInDate, setWalkInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [walkInMinutes, setWalkInMinutes] = useState(600);
  const [walkInServiceId, setWalkInServiceId] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInEmail, setWalkInEmail] = useState("");
  const [walkInSource, setWalkInSource] = useState<"WALK_IN" | "PHONE">("WALK_IN");

  // New staff form
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffTitle, setNewStaffTitle] = useState("");

  // New holiday form
  const [holidayName, setHolidayName] = useState("");
  const [holidayDate, setHolidayDate] = useState("");

  // New resource / seat form
  const [resourceName, setResourceName] = useState("");
  const [resourceType, setResourceType] = useState("Styling Station");
  const [resourceCapacity, setResourceCapacity] = useState(1);

  const loadAll = useCallback(async () => {
    const [ovRes, apRes, svRes, stRes, cuRes, seRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch(
        `/api/admin/appointments?${new URLSearchParams({
          ...(apptStatusFilter ? { status: apptStatusFilter } : {}),
          ...(apptSearch ? { q: apptSearch } : {}),
        }).toString()}`
      ),
      fetch("/api/admin/services"),
      fetch("/api/admin/staff"),
      fetch(`/api/admin/customers?q=${encodeURIComponent(customerSearch)}`),
      fetch("/api/admin/settings"),
    ]);

    if (ovRes.ok) setOverview(await ovRes.json());
    if (apRes.ok) {
      const data = await apRes.json();
      setAppointments(data.appointments ?? []);
    }
    if (svRes.ok) {
      const data = await svRes.json();
      setCategories(data.categories ?? []);
      const firstSvc = data.categories?.flatMap((c: CategoryWithServices) => c.services)[0];
      if (firstSvc && !walkInServiceId) setWalkInServiceId(firstSvc.id);
    }
    if (stRes.ok) {
      const data = await stRes.json();
      setStaff(data.staff ?? []);
    }
    if (cuRes.ok) {
      const data = await cuRes.json();
      setCustomers(data.customers ?? []);
    }
    if (seRes.ok) {
      setSettingsData(await seRes.json());
    }
  }, [apptSearch, apptStatusFilter, customerSearch, walkInServiceId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function updateAppointment(appointmentId: string, payload: Record<string, string>) {
    const res = await fetch("/api/admin/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appointmentId, ...payload }),
    });
    if (res.ok) {
      setNotice("Appointment updated.");
      loadAll();
    }
  }

  async function createWalkIn(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dateStr: walkInDate,
        startMinutes: Number(walkInMinutes),
        serviceIds: [walkInServiceId],
        fullName: walkInName,
        phone: walkInPhone,
        email: walkInEmail,
        source: walkInSource,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error ?? "Could not create booking.");
      return;
    }
    setWalkInOpen(false);
    setWalkInName("");
    setWalkInPhone("");
    setWalkInEmail("");
    setNotice(`Created ${walkInSource.replace("_", " ")} appointment ${data.publicRef}.`);
    loadAll();
  }

  async function toggleServiceFlag(id: string, field: "onlineBookingEnabled" | "isActive" | "isDraft", value: boolean) {
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: value }),
    });
    if (res.ok) {
      setNotice("Service updated.");
      loadAll();
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    const allServiceIds = categories.flatMap((c) => c.services.map((s) => s.id));
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newStaffName,
        title: newStaffTitle,
        isActive: true,
        isApproved: true,
        serviceIds: allServiceIds,
      }),
    });
    if (res.ok) {
      setNewStaffName("");
      setNewStaffTitle("");
      setNotice("Specialist added and linked to active services.");
      loadAll();
    }
  }

  async function togglePublicBooking(enabled: boolean) {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_settings",
        settings: { publicBookingEnabled: enabled },
      }),
    });
    if (res.ok) {
      setNotice(`Public online booking ${enabled ? "enabled" : "disabled"}.`);
      loadAll();
    }
  }

  async function addHoliday(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_holiday",
        holiday: { name: holidayName, date: holidayDate, isClosed: true },
      }),
    });
    if (res.ok) {
      setHolidayName("");
      setHolidayDate("");
      setNotice("Holiday added.");
      loadAll();
    }
  }

  async function addResource(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_resource",
        resource: {
          name: resourceName,
          type: resourceType,
          capacity: Number(resourceCapacity),
          isActive: true,
        },
      }),
    });
    if (res.ok) {
      setResourceName("");
      setResourceCapacity(1);
      setNotice("Salon resource/seat capacity saved.");
      loadAll();
    }
  }

  return (
    <section className="py-10 bg-[#F9F6F0] min-h-screen">
      <div className="editorial-container space-y-8">
        {/* Top Bar */}
        <div className="bg-white border border-[#DFD5CA] p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="editorial-eyebrow text-[#C9974D]">Triza’s Beauty Salon · Operations</p>
            <h1 className="font-serif text-3xl text-[#49260F]">Triza’s Studio Manager</h1>
            <p className="text-xs text-[#75675E] mt-0.5">
              Signed in as {user.name} ({user.role}) · Eastern Time (America/New_York)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setWalkInOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
            >
              <Plus className="h-3.5 w-3.5" />
              Walk-In / Phone Booking
            </button>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#DFD5CA] text-[#49260F] text-xs uppercase tracking-[0.14em]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#DFD5CA] text-[#75675E] text-xs uppercase tracking-[0.14em] hover:text-[#49260F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {notice && (
          <div className="bg-white border border-[#C9974D] px-5 py-3 text-sm text-[#49260F] flex justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Walk-in Modal/Drawer */}
        {walkInOpen && (
          <form onSubmit={createWalkIn} className="bg-white border border-[#49260F] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#49260F]">New Walk-In or Phone Appointment</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <select
                value={walkInSource}
                onChange={(e) => setWalkInSource(e.target.value as "WALK_IN" | "PHONE")}
                className="px-3 py-2 border border-[#DFD5CA]"
              >
                <option value="WALK_IN">Walk-In</option>
                <option value="PHONE">Phone</option>
              </select>
              <select
                value={walkInServiceId}
                onChange={(e) => setWalkInServiceId(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA]"
              >
                {categories.flatMap((c) =>
                  c.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="date"
                value={walkInDate}
                onChange={(e) => setWalkInDate(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA]"
              />
              <input
                type="number"
                min={600}
                max={1200}
                step={15}
                value={walkInMinutes}
                onChange={(e) => setWalkInMinutes(Number(e.target.value))}
                placeholder="Start min (e.g. 600 = 10:00 AM)"
                className="px-3 py-2 border border-[#DFD5CA]"
              />
              <input
                required
                placeholder="Customer Full Name"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA]"
              />
              <input
                required
                placeholder="Phone"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA]"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={walkInEmail}
                onChange={(e) => setWalkInEmail(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
              >
                Create Booking
              </button>
            </div>
          </form>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "overview", label: "Overview & Reports", icon: BarChart3 },
              { key: "appointments", label: "Appointments", icon: Calendar },
              { key: "services", label: "Service Catalog", icon: Scissors },
              { key: "staff", label: "Staff", icon: Users },
              { key: "customers", label: "Customers CRM", icon: Users },
              { key: "settings", label: "Hours & Settings", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] border ${
                  tab === item.key
                    ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                    : "bg-white text-[#49260F] border-[#DFD5CA]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB: OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Today's Appointments", value: overview.metrics.todayCount },
                { label: "Upcoming", value: overview.metrics.upcomingCount },
                { label: "Completed", value: overview.metrics.completedCount },
                { label: "Active Waitlist", value: overview.metrics.waitlistCount },
                {
                  label: "Estimated Booking Value",
                  value: `$${(overview.metrics.estimatedRevenueCents / 100).toFixed(2)}`,
                },
                {
                  label: "Collected Revenue",
                  value: `$${(overview.metrics.collectedRevenueCents / 100).toFixed(2)}`,
                },
                { label: "Cancellations", value: overview.metrics.cancelledCount },
                { label: "No-Shows", value: overview.metrics.noShowCount },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#DFD5CA] p-5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">{stat.label}</p>
                  <p className="font-serif text-3xl text-[#49260F] mt-2">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
                <h2 className="font-serif text-2xl text-[#49260F]">Most Booked Services</h2>
                {overview.topServices.length === 0 ? (
                  <p className="text-sm text-[#75675E]">No recorded bookings yet.</p>
                ) : (
                  <ul className="divide-y divide-[#DFD5CA] text-sm">
                    {overview.topServices.map((s) => (
                      <li key={s.name} className="py-2 flex justify-between">
                        <span className="text-[#49260F]">{s.name}</span>
                        <span className="text-[#75675E]">{s.count} bookings</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#49260F]">Exports & Audit</h2>
                  <div className="flex gap-2">
                    <a
                      href="/api/admin/export?type=appointments"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#49260F] text-xs uppercase tracking-[0.12em] text-[#49260F]"
                    >
                      <Download className="h-3.5 w-3.5" /> Appointments CSV
                    </a>
                    <a
                      href="/api/admin/export?type=audit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#DFD5CA] text-xs uppercase tracking-[0.12em] text-[#49260F]"
                    >
                      <Download className="h-3.5 w-3.5" /> Audit CSV
                    </a>
                  </div>
                </div>
                <div className="divide-y divide-[#DFD5CA] text-xs">
                  {overview.notifications.slice(0, 5).map((n) => (
                    <div key={n.id} className="py-2">
                      <p className="font-medium text-[#49260F]">{n.title}</p>
                      <p className="text-[#75675E]">{n.message}</p>
                    </div>
                  ))}
                  {overview.notifications.length === 0 && (
                    <p className="text-sm text-[#75675E]">No recent notifications.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: APPOINTMENTS */}
        {tab === "appointments" && (
          <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
            <div className="flex flex-wrap gap-3 justify-between">
              <input
                type="search"
                value={apptSearch}
                onChange={(e) => setApptSearch(e.target.value)}
                placeholder="Search reference, name, phone..."
                className="px-4 py-2 border border-[#DFD5CA] text-sm w-full sm:w-72"
              />
              <select
                value={apptStatusFilter}
                onChange={(e) => setApptStatusFilter(e.target.value)}
                className="px-4 py-2 border border-[#DFD5CA] text-sm"
              >
                <option value="">All Statuses</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CHECKED_IN">Checked In</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="NO_SHOW">No Show</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DFD5CA] text-[10px] uppercase tracking-[0.14em] text-[#75675E]">
                  <tr>
                    <th className="py-2 pr-3">Ref</th>
                    <th className="py-2 pr-3">Guest</th>
                    <th className="py-2 pr-3">Services</th>
                    <th className="py-2 pr-3">Time (ET)</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD5CA]">
                  {appointments.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-3 font-medium text-[#49260F]">{a.publicRef}</td>
                      <td className="py-3 pr-3">
                        <p className="text-[#49260F]">{a.customer.fullName}</p>
                        <p className="text-xs text-[#75675E]">{a.customer.phone}</p>
                      </td>
                      <td className="py-3 pr-3 text-xs text-[#49260F]">
                        {a.items.map((i) => i.serviceNameSnap).join(", ")}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[#75675E]">
                        {new Date(a.startAt).toLocaleString("en-US", {
                          timeZone: "America/New_York",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={a.status}
                          onChange={(e) => updateAppointment(a.id, { status: e.target.value })}
                          className="px-2 py-1 border border-[#DFD5CA] text-xs"
                        >
                          <option value="CONFIRMED">Confirmed</option>
                          <option value="CHECKED_IN">Checked In</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                          <option value="NO_SHOW">No Show</option>
                        </select>
                      </td>
                      <td className="py-3">
                        <select
                          value={a.payments[0]?.status ?? "UNPAID"}
                          onChange={(e) =>
                            updateAppointment(a.id, {
                              paymentStatus: e.target.value,
                              paymentMethod: "CASH",
                            })
                          }
                          className="px-2 py-1 border border-[#DFD5CA] text-xs"
                        >
                          <option value="UNPAID">Unpaid</option>
                          <option value="PAID">Paid</option>
                          <option value="PARTIALLY_PAID">Partially Paid</option>
                          <option value="REFUNDED">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#75675E]">
                        No appointments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: SERVICES */}
        {tab === "services" && (
          <div className="space-y-4">
            {categories.map((cat) => (
              <div key={cat.id} className="bg-white border border-[#DFD5CA] p-6 space-y-3">
                <h2 className="font-serif text-2xl text-[#49260F]">{cat.name}</h2>
                <div className="divide-y divide-[#DFD5CA]">
                  {cat.services.map((svc) => (
                    <div key={svc.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-[#49260F]">{svc.name}</p>
                        <p className="text-xs text-[#75675E]">
                          {svc.priceCents !== null ? `$${(svc.priceCents / 100).toFixed(2)}` : "Price Unset"} ·{" "}
                          {svc.durationMinutes !== null ? `${svc.durationMinutes} min` : "Duration Unset"} ·{" "}
                          {svc.isDraft ? "Draft" : "Published"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            toggleServiceFlag(svc.id, "onlineBookingEnabled", !svc.onlineBookingEnabled)
                          }
                          className={`px-3 py-1.5 text-xs border ${
                            svc.onlineBookingEnabled
                              ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]"
                              : "bg-[#F9F6F0] text-[#49260F] border-[#DFD5CA]"
                          }`}
                        >
                          {svc.onlineBookingEnabled ? "Online Booking On" : "Online Booking Off"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: STAFF */}
        {tab === "staff" && (
          <div className="bg-white border border-[#DFD5CA] p-6 space-y-6">
            <form onSubmit={handleAddStaff} className="flex flex-wrap gap-3">
              <input
                required
                placeholder="Specialist Full Name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA] text-sm"
              />
              <input
                required
                placeholder="Title (e.g. Senior Stylist)"
                value={newStaffTitle}
                onChange={(e) => setNewStaffTitle(e.target.value)}
                className="px-3 py-2 border border-[#DFD5CA] text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
              >
                Add Approved Specialist
              </button>
            </form>

            <div className="divide-y divide-[#DFD5CA]">
              {staff.map((m) => (
                <div key={m.id} className="py-3 flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#49260F]">{m.name}</p>
                    <p className="text-xs text-[#75675E]">{m.title ?? "Specialist"}</p>
                  </div>
                  <span className="text-xs text-[#49260F]">
                    {m.isActive && m.isApproved ? "Active & Approved" : "Inactive / Unapproved"}
                  </span>
                </div>
              ))}
              {staff.length === 0 && (
                <p className="py-4 text-sm text-[#75675E]">
                  No approved staff configured yet. Add genuine salon specialists above before enabling public online booking.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB: CUSTOMERS */}
        {tab === "customers" && (
          <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
            <input
              type="search"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Search customers by name, phone, or email..."
              className="px-4 py-2 border border-[#DFD5CA] text-sm w-full sm:w-80"
            />
            <div className="divide-y divide-[#DFD5CA]">
              {customers.map((c) => (
                <div key={c.id} className="py-3 flex flex-wrap justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-[#49260F]">{c.fullName}</p>
                    <p className="text-xs text-[#75675E]">
                      {c.phone} · {c.email}
                    </p>
                  </div>
                  <p className="text-xs text-[#75675E]">
                    Cancellations: {c.cancelCount} · No-Shows: {c.noShowCount}
                  </p>
                </div>
              ))}
              {customers.length === 0 && (
                <p className="py-4 text-sm text-[#75675E]">No customer records yet.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB: SETTINGS */}
        {tab === "settings" && settingsData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#49260F]">Online Booking & Policy</h2>
              {settingsData.settings && (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between p-4 bg-[#F9F6F0] border border-[#DFD5CA]">
                    <div>
                      <p className="font-medium text-[#49260F]">Public Online Booking</p>
                      <p className="text-xs text-[#75675E]">
                        Enable only after staff & service prices are approved.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePublicBooking(!settingsData.settings!.publicBookingEnabled)}
                      className={`px-4 py-2 text-xs uppercase tracking-[0.14em] ${
                        settingsData.settings.publicBookingEnabled
                          ? "bg-emerald-700 text-white"
                          : "bg-[#49260F] text-[#F9F6F0]"
                      }`}
                    >
                      {settingsData.settings.publicBookingEnabled ? "Enabled" : "Disabled"}
                    </button>
                  </div>
                  <p className="text-xs text-[#75675E]">
                    Slot Interval: {settingsData.settings.slotIntervalMinutes} min · Min Notice:{" "}
                    {settingsData.settings.minBookingNoticeMinutes} min · Hold:{" "}
                    {settingsData.settings.holdDurationMinutes} min · Window:{" "}
                    {settingsData.settings.maxBookingWindowDays} days
                  </p>
                </div>
              )}

              <h3 className="font-serif text-xl text-[#49260F] pt-3">Business Operating Hours</h3>
              <ul className="divide-y divide-[#DFD5CA] text-xs">
                {settingsData.hours.map((h) => (
                  <li key={h.dayOfWeek} className="py-2 flex justify-between">
                    <span className="font-medium text-[#49260F]">{WEEKDAYS[h.dayOfWeek]}</span>
                    <span className="text-[#75675E]">
                      {h.isOpen ? `${h.openTime} – ${h.closeTime}` : "Closed"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#49260F]">Holidays & Closures</h2>
              <form onSubmit={addHoliday} className="flex flex-wrap gap-2">
                <input
                  required
                  placeholder="Holiday Name"
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  className="px-3 py-2 border border-[#DFD5CA] text-sm flex-1"
                />
                <input
                  required
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="px-3 py-2 border border-[#DFD5CA] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
                >
                  Add
                </button>
              </form>
              <ul className="divide-y divide-[#DFD5CA] text-sm">
                {settingsData.holidays.map((h) => (
                  <li key={h.id} className="py-2 flex justify-between">
                    <span className="text-[#49260F]">{h.name}</span>
                    <span className="text-[#75675E]">{h.date}</span>
                  </li>
                ))}
                {settingsData.holidays.length === 0 && (
                  <li className="py-2 text-xs text-[#75675E]">No holidays configured.</li>
                )}
              </ul>

              <h3 className="font-serif text-xl text-[#49260F] pt-4 border-t border-[#DFD5CA]">
                Salon Seats &amp; Resources
              </h3>
              <form onSubmit={addResource} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  required
                  placeholder="Name (e.g. Chair 1)"
                  value={resourceName}
                  onChange={(e) => setResourceName(e.target.value)}
                  className="px-3 py-2 border border-[#DFD5CA] text-sm sm:col-span-2"
                />
                <input
                  required
                  type="number"
                  min={1}
                  max={50}
                  value={resourceCapacity}
                  onChange={(e) => setResourceCapacity(Number(e.target.value))}
                  className="px-3 py-2 border border-[#DFD5CA] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
                >
                  Save Seat
                </button>
              </form>
              <ul className="divide-y divide-[#DFD5CA] text-sm">
                {settingsData.resources.map((r) => (
                  <li key={r.id} className="py-2 flex justify-between">
                    <span className="text-[#49260F]">
                      {r.name} ({r.type})
                    </span>
                    <span className="text-[#75675E]">Capacity: {r.capacity}</span>
                  </li>
                ))}
                {settingsData.resources.length === 0 && (
                  <li className="py-2 text-xs text-[#75675E]">No tracked seats or rooms configured yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
