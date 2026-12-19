"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  Download,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Tag,
  Users,
  X,
} from "lucide-react";
import type { CmsDataPayload } from "@/components/admin/CmsModulesPanel";
import type { UsersSecurityPayload } from "@/components/admin/SystemSecurityPanel";
import type { AdminCategoryGroup } from "@/components/admin/ServicesManagerPanel";

const CmsModulesPanel = dynamic(
  () => import("@/components/admin/CmsModulesPanel").then((m) => m.CmsModulesPanel),
  { ssr: false }
);
const SystemSecurityPanel = dynamic(
  () => import("@/components/admin/SystemSecurityPanel").then((m) => m.SystemSecurityPanel),
  { ssr: false }
);
const ServicesManagerPanel = dynamic(
  () => import("@/components/admin/ServicesManagerPanel").then((m) => m.ServicesManagerPanel),
  { ssr: false }
);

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
    totalCustomers: number;
    returningCustomers: number;
    activeStaffCount: number;
    totalSeatCapacity: number;
    newEnquiriesCount: number;
    pendingReviewsCount: number;
    unreadNotifications: number;
  };
  charts: {
    dailyTrend: { date: string; count: number; revenueCents: number }[];
    sourceDistribution: { source: string; count: number }[];
    peakHours: { hourLabel: string; count: number }[];
  };
  topServices: { name: string; count: number }[];
  notifications: NotificationItem[];
}

interface NotificationItem {
  id: string;
  type: string;
  category: string;
  priority: string;
  title: string;
  message: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

interface LiveSalonPayload {
  todayDate: string;
  inProgress: AppointmentRow[];
  arrivingSoon: AppointmentRow[];
  delayed: AppointmentRow[];
  todayAppointments: AppointmentRow[];
  staffLive: { id: string; name: string; title: string | null; status: string }[];
  resourceLive: { id: string; name: string; type: string; capacity: number; occupied: number; available: number }[];
  waitlistWaiting: { id: string; preferredDate: string; timePreference: string; customer: { fullName: string; phone: string } }[];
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
  noShowCount: number;
  cancelCount: number;
}

interface SettingsPayload {
  settings: {
    slotIntervalMinutes: number;
    maxBookingWindowDays: number;
    minBookingNoticeMinutes: number;
    holdDurationMinutes: number;
    publicBookingEnabled: boolean;
  } | null;
  hours: { dayOfWeek: number; isOpen: boolean; openTime: string; closeTime: string }[];
  holidays: { id: string; name: string; date: string; isClosed: boolean }[];
  resources: { id: string; name: string; type: string; capacity: number; isActive: boolean }[];
}

type TabKey =
  | "overview"
  | "live"
  | "appointments"
  | "services"
  | "staff"
  | "customers"
  | "cms"
  | "media"
  | "articles"
  | "reviews"
  | "enquiries"
  | "promotions"
  | "seo"
  | "notifications"
  | "users"
  | "security"
  | "settings";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const NAV_GROUPS: {
  group: string;
  items: { key: TabKey; label: string; icon: typeof BarChart3 }[];
}[] = [
  {
    group: "Operations",
    items: [
      { key: "overview", label: "Overview & Reports", icon: BarChart3 },
      { key: "live", label: "Live Salon Overview", icon: Activity },
      { key: "appointments", label: "Appointments", icon: Calendar },
    ],
  },
  {
    group: "Catalog & Team",
    items: [
      { key: "services", label: "Services & Pricing", icon: Scissors },
      { key: "staff", label: "Staff & Schedules", icon: Users },
      { key: "customers", label: "Customers CRM", icon: Users },
    ],
  },
  {
    group: "Website & Marketing",
    items: [
      { key: "cms", label: "Content CMS", icon: Sparkles },
      { key: "media", label: "Gallery & Media", icon: ImageIcon },
      { key: "articles", label: "Articles & Journal", icon: FileText },
      { key: "reviews", label: "Reviews", icon: Star },
      { key: "enquiries", label: "Enquiries Inbox", icon: Inbox },
      { key: "promotions", label: "Promotions", icon: Tag },
      { key: "seo", label: "SEO Metadata", icon: Globe },
    ],
  },
  {
    group: "System & Security",
    items: [
      { key: "notifications", label: "Notification Center", icon: Bell },
      { key: "users", label: "Users & RBAC", icon: Shield },
      { key: "security", label: "Backups & Audit", icon: Shield },
      { key: "settings", label: "Hours, Seats & Settings", icon: Settings },
    ],
  },
];

export function StudioManagerClient({ user }: { user: AdminUser }) {
  const router = useRouter();
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rangeDays, setRangeDays] = useState(30);

  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [liveData, setLiveData] = useState<LiveSalonPayload | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [categories, setCategories] = useState<CategoryWithServices[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [settingsData, setSettingsData] = useState<SettingsPayload | null>(null);
  const [cmsData, setCmsData] = useState<CmsDataPayload | null>(null);
  const [usersData, setUsersData] = useState<UsersSecurityPayload | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  // Global search (Ctrl+K / Cmd+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [globalResults, setGlobalResults] = useState<
    { type: string; id: string; title: string; subtitle: string | null; tab: TabKey }[]
  >([]);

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

  // Staff / Holiday / Resource forms
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffTitle, setNewStaffTitle] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const [holidayDate, setHolidayDate] = useState("");
  const [resourceName, setResourceName] = useState("");
  const resourceType = "Styling Station";
  const [resourceCapacity, setResourceCapacity] = useState(1);

  const loadAll = useCallback(async () => {
    const requests: Promise<void>[] = [
      fetch("/api/admin/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setNotifications(d.notifications ?? []);
            setUnreadCount(d.unreadCount ?? 0);
          }
        }),
    ];

    if (tab === "overview") {
      requests.push(
        fetch(`/api/admin/overview?days=${rangeDays}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setOverview(d)),
        fetch("/api/admin/services")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.categories) {
              setCategories(d.categories);
              const firstSvc = d.categories.flatMap((c: CategoryWithServices) => c.services)[0];
              if (firstSvc && !walkInServiceId) setWalkInServiceId(firstSvc.id);
            }
          })
      );
    } else if (tab === "live") {
      requests.push(
        fetch("/api/admin/live")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setLiveData(d))
      );
    } else if (tab === "appointments") {
      requests.push(
        fetch(
          `/api/admin/appointments?${new URLSearchParams({
            ...(apptStatusFilter ? { status: apptStatusFilter } : {}),
            ...(apptSearch ? { q: apptSearch } : {}),
          }).toString()}`
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setAppointments(d.appointments ?? []))
      );
    } else if (tab === "services") {
      requests.push(
        fetch("/api/admin/services")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setCategories(d.categories ?? [])),
        fetch("/api/admin/staff")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setStaff(d.staff ?? [])),
        fetch("/api/admin/settings")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setSettingsData(d)),
        fetch("/api/admin/cms")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setCmsData(d))
      );
    } else if (tab === "staff") {
      requests.push(
        fetch("/api/admin/staff")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setStaff(d.staff ?? []))
      );
    } else if (tab === "customers") {
      requests.push(
        fetch(`/api/admin/customers?q=${encodeURIComponent(customerSearch)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setCustomers(d.customers ?? []))
      );
    } else if (tab === "settings") {
      requests.push(
        fetch("/api/admin/settings")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setSettingsData(d))
      );
    } else if (tab === "users" || tab === "security") {
      requests.push(
        fetch("/api/admin/users")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setUsersData(d))
      );
    } else if (tab !== "notifications") {
      requests.push(
        fetch("/api/admin/cms")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setCmsData(d))
      );
    }

    await Promise.all(requests);
  }, [tab, rangeDays, apptSearch, apptStatusFilter, customerSearch, walkInServiceId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Real-time SSE notifications & Ctrl+K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);

    let es: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      es = new EventSource("/api/admin/notifications/stream");
      es.addEventListener("notification", () => {
        loadAll();
      });
    }

    return () => {
      window.removeEventListener("keydown", onKey);
      if (es) es.close();
    };
  }, [loadAll]);

  // Global search debounced fetch
  useEffect(() => {
    if (!searchOpen || globalQuery.trim().length < 2) {
      setGlobalResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/admin/search?q=${encodeURIComponent(globalQuery)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setGlobalResults(d.results ?? []))
        .catch(() => {});
    }, 180);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchOpen, globalQuery]);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function markNotification(action: "mark_read" | "mark_all_read" | "archive", id?: string) {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id }),
    });
    if (res.ok) {
      const data = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
      loadAll();
    }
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
      setNotice("Salon seat/resource capacity saved.");
      loadAll();
    }
  }

  // Reset main content scroll position to top whenever switching admin modules
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    document.documentElement.scrollTop = 0;
  }, [tab]);

  const currentTabLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === tab)?.label ?? "Dashboard";

  return (
    <div className="min-h-screen flex bg-[#F9F6F0] text-[#49260F]">
      {/* Collapsible Left Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-16"
        } shrink-0 border-r border-[#DFD5CA] bg-white text-[#49260F] transition-all duration-200 flex flex-col`}
      >
        <div className="p-4 border-b border-[#DFD5CA] flex items-center justify-between">
          {sidebarOpen && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#C9974D]">Triza’s</p>
              <p className="font-serif text-lg text-[#49260F]">Studio Manager</p>
            </div>
          )}
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((o) => !o)}
            className="p-1.5 border border-[#DFD5CA] hover:border-[#49260F]"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-5">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              {sidebarOpen && (
                <p className="px-2 text-[10px] uppercase tracking-[0.16em] text-[#75675E] pb-1">
                  {grp.group}
                </p>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    title={item.label}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs transition-colors ${
                      active
                        ? "bg-[#49260F] text-[#F9F6F0]"
                        : "text-[#49260F] hover:bg-[#F9F6F0]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {sidebarOpen && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div ref={mainScrollRef} className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#DFD5CA] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-[#49260F]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">
              Triza’s Studio Manager / {currentTabLabel}
            </p>
            <p className="text-xs text-[#75675E]">
              {user.name} ({user.role}) · Jersey City, NJ (ET)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#DFD5CA] text-xs text-[#75675E] hover:border-[#49260F]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search (Ctrl+K)</span>
            </button>

            <button
              type="button"
              onClick={() => setWalkInOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.12em]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Walk-In / Phone</span>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 border border-[#DFD5CA] hover:border-[#49260F]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C9974D] text-[#49260F] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DFD5CA] shadow-xl z-50 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#DFD5CA] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                      Notifications ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => markNotification("mark_all_read")}
                      className="text-[11px] underline text-[#75675E]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#DFD5CA]">
                    {notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="py-2 text-xs">
                        <p className="font-medium text-[#49260F]">{n.title}</p>
                        <p className="text-[#75675E]">{n.message}</p>
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <p className="py-3 text-xs text-[#75675E]">No notifications yet.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setTab("notifications");
                    }}
                    className="w-full py-2 border border-[#49260F] text-xs uppercase tracking-[0.12em]"
                  >
                    Open Notification Center
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={loadAll}
              aria-label="Refresh data"
              className="p-2 border border-[#DFD5CA] hover:border-[#49260F]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#DFD5CA] text-xs text-[#75675E] hover:text-[#49260F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Global Search Modal */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-24 px-4">
            <div className="bg-white border border-[#DFD5CA] w-full max-w-lg p-5 space-y-4 text-[#49260F]">
              <div className="flex items-center gap-2 border-b border-[#DFD5CA] pb-3">
                <Search className="h-4 w-4 text-[#75675E]" />
                <input
                  autoFocus
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search customers, booking refs, services, staff..."
                  className="flex-1 text-sm focus:outline-none"
                />
                <button type="button" onClick={() => setSearchOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#DFD5CA]">
                {globalResults.map((r) => (
                  <button
                    key={`${r.type}-${r.id}`}
                    type="button"
                    onClick={() => {
                      setTab(r.tab);
                      setSearchOpen(false);
                    }}
                    className="w-full py-2.5 text-left flex justify-between text-sm hover:bg-[#F9F6F0] px-2"
                  >
                    <span>{r.title}</span>
                    <span className="text-xs text-[#75675E]">{r.type}</span>
                  </button>
                ))}
                {globalQuery.length >= 2 && globalResults.length === 0 && (
                  <p className="py-4 text-xs text-[#75675E]">No matching records found.</p>
                )}
              </div>
            </div>
          </div>
        )}

        <main className="p-6 space-y-6">
          {notice && (
            <div className="bg-white border border-[#C9974D] px-5 py-3 text-sm text-[#49260F] flex justify-between">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="text-xs underline">
                Dismiss
              </button>
            </div>
          )}

          {walkInOpen && (
            <form onSubmit={createWalkIn} className="bg-white border border-[#49260F] p-6 space-y-4 text-[#49260F]">
              <h2 className="font-serif text-2xl">New Walk-In or Phone Appointment</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <select value={walkInSource} onChange={(e) => setWalkInSource(e.target.value as "WALK_IN" | "PHONE")} className="px-3 py-2 border border-[#DFD5CA]">
                  <option value="WALK_IN">Walk-In</option>
                  <option value="PHONE">Phone</option>
                </select>
                <select value={walkInServiceId} onChange={(e) => setWalkInServiceId(e.target.value)} className="px-3 py-2 border border-[#DFD5CA]">
                  {categories.flatMap((c) => c.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
                <input type="date" value={walkInDate} onChange={(e) => setWalkInDate(e.target.value)} className="px-3 py-2 border border-[#DFD5CA]" />
                <input type="number" min={600} max={1200} step={15} value={walkInMinutes} onChange={(e) => setWalkInMinutes(Number(e.target.value))} className="px-3 py-2 border border-[#DFD5CA]" />
                <input required placeholder="Customer Full Name" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} className="px-3 py-2 border border-[#DFD5CA]" />
                <input required placeholder="Phone" value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} className="px-3 py-2 border border-[#DFD5CA]" />
                <input required type="email" placeholder="Email" value={walkInEmail} onChange={(e) => setWalkInEmail(e.target.value)} className="px-3 py-2 border border-[#DFD5CA]" />
                <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">
                  Create Booking
                </button>
              </div>
            </form>
          )}

          {/* OVERVIEW & REPORTS */}
          {tab === "overview" && overview && (
            <div className="space-y-6 text-[#49260F]">
              <div className="bg-white border border-[#DFD5CA] p-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#75675E]">Quick Actions</span>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button type="button" onClick={() => setWalkInOpen(true)} className="px-3 py-1.5 bg-[#49260F] text-[#F9F6F0]">+ Appointment</button>
                  <button type="button" onClick={() => setTab("services")} className="px-3 py-1.5 border border-[#DFD5CA] hover:border-[#49260F]">Manage Services</button>
                  <button type="button" onClick={() => setTab("media")} className="px-3 py-1.5 border border-[#DFD5CA] hover:border-[#49260F]">Upload Media</button>
                  <button type="button" onClick={() => setTab("live")} className="px-3 py-1.5 border border-[#DFD5CA] hover:border-[#49260F]">Live Salon</button>
                  <button type="button" onClick={() => setTab("notifications")} className="px-3 py-1.5 border border-[#DFD5CA] hover:border-[#49260F]">Notifications ({unreadCount})</button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-serif text-3xl">Business Overview &amp; Analytics</h1>
                <select
                  value={rangeDays}
                  onChange={(e) => setRangeDays(Number(e.target.value))}
                  className="px-3 py-2 bg-white border border-[#DFD5CA] text-xs"
                >
                  <option value={1}>Today</option>
                  <option value={7}>Last 7 Days</option>
                  <option value={30}>Last 30 Days</option>
                  <option value={90}>Last 90 Days</option>
                </select>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Today's Appointments", value: overview.metrics.todayCount },
                  { label: "Upcoming", value: overview.metrics.upcomingCount },
                  { label: "Completed", value: overview.metrics.completedCount },
                  { label: "Active Waitlist", value: overview.metrics.waitlistCount },
                  { label: "Estimated Value", value: `$${(overview.metrics.estimatedRevenueCents / 100).toFixed(2)}` },
                  { label: "Collected Revenue", value: `$${(overview.metrics.collectedRevenueCents / 100).toFixed(2)}` },
                  { label: "Active Specialists", value: overview.metrics.activeStaffCount },
                  { label: "Tracked Seats", value: overview.metrics.totalSeatCapacity },
                  { label: "Customers", value: overview.metrics.totalCustomers },
                  { label: "Returning Customers", value: overview.metrics.returningCustomers },
                  { label: "New Enquiries", value: overview.metrics.newEnquiriesCount },
                  { label: "Cancellations / No-Show", value: `${overview.metrics.cancelledCount} / ${overview.metrics.noShowCount}` },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-[#DFD5CA] p-4">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">{stat.label}</p>
                    <p className="font-serif text-2xl text-[#49260F] mt-1 tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
                  <h2 className="font-serif text-xl">7-Day Appointment Trend</h2>
                  <div className="flex items-end gap-2 h-32 pt-4">
                    {overview.charts.dailyTrend.map((d) => {
                      const max = Math.max(1, ...overview.charts.dailyTrend.map((x) => x.count));
                      const pct = Math.round((d.count / max) * 100);
                      return (
                        <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[10px] text-[#75675E]">{d.count}</span>
                          <div className="w-full bg-[#F9F6F0] h-20 flex items-end">
                            <div className="w-full bg-[#49260F]" style={{ height: `${Math.max(4, pct)}%` }} />
                          </div>
                          <span className="text-[10px] text-[#75675E]">{d.date}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
                  <h2 className="font-serif text-xl">Most Booked Services</h2>
                  {overview.topServices.length === 0 ? (
                    <p className="text-sm text-[#75675E]">No recorded bookings yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#DFD5CA] text-sm">
                      {overview.topServices.map((s) => (
                        <li key={s.name} className="py-2 flex justify-between">
                          <span>{s.name}</span>
                          <span className="text-[#75675E]">{s.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
                  <h2 className="font-serif text-xl">Peak Hours &amp; Exports</h2>
                  <ul className="divide-y divide-[#DFD5CA] text-xs">
                    {overview.charts.peakHours.map((p) => (
                      <li key={p.hourLabel} className="py-2 flex justify-between">
                        <span>{p.hourLabel}</span>
                        <span className="text-[#75675E]">{p.count} bookings</span>
                      </li>
                    ))}
                    {overview.charts.peakHours.length === 0 && (
                      <li className="py-2 text-[#75675E]">No peak-hour data recorded yet.</li>
                    )}
                  </ul>
                  <div className="flex gap-2 pt-2">
                    <a href="/api/admin/export?type=appointments" className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#49260F] text-xs">
                      <Download className="h-3.5 w-3.5" /> Appointments CSV
                    </a>
                    <a href="/api/admin/export?type=audit" className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#DFD5CA] text-xs">
                      <Download className="h-3.5 w-3.5" /> Audit CSV
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LIVE SALON OVERVIEW */}
          {tab === "live" && liveData && (
            <div className="space-y-6 text-[#49260F]">
              <h1 className="font-serif text-3xl">Live Salon Overview · {liveData.todayDate}</h1>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#DFD5CA] p-5 space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#C9974D]">In Progress ({liveData.inProgress.length})</p>
                  {liveData.inProgress.map((a) => (
                    <div key={a.id} className="text-xs border-t border-[#DFD5CA] pt-2 flex justify-between">
                      <span>{a.customer.fullName}</span>
                      <button type="button" onClick={() => updateAppointment(a.id, { status: "COMPLETED" })} className="underline">Complete</button>
                    </div>
                  ))}
                  {liveData.inProgress.length === 0 && <p className="text-xs text-[#75675E]">No appointments currently in progress.</p>}
                </div>

                <div className="bg-white border border-[#DFD5CA] p-5 space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#C9974D]">Arriving Soon ({liveData.arrivingSoon.length})</p>
                  {liveData.arrivingSoon.map((a) => (
                    <div key={a.id} className="text-xs border-t border-[#DFD5CA] pt-2 flex justify-between">
                      <span>{a.customer.fullName}</span>
                      <button type="button" onClick={() => updateAppointment(a.id, { status: "CHECKED_IN" })} className="underline">Check In</button>
                    </div>
                  ))}
                  {liveData.arrivingSoon.length === 0 && <p className="text-xs text-[#75675E]">No imminent arrivals.</p>}
                </div>

                <div className="bg-white border border-[#DFD5CA] p-5 space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#C9974D]">Staff &amp; Seat Status</p>
                  {liveData.staffLive.map((s) => (
                    <div key={s.id} className="text-xs flex justify-between">
                      <span>{s.name}</span>
                      <span className="text-[#75675E]">{s.status.replace("_", " ")}</span>
                    </div>
                  ))}
                  {liveData.resourceLive.map((r) => (
                    <div key={r.id} className="text-xs flex justify-between border-t border-[#DFD5CA] pt-1">
                      <span>{r.name}</span>
                      <span className="text-[#75675E]">{r.available}/{r.capacity} free</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* APPOINTMENTS */}
          {tab === "appointments" && (
            <div className="bg-white border border-[#DFD5CA] p-6 space-y-4 text-[#49260F]">
              <div className="flex flex-wrap gap-3 justify-between">
                <input type="search" value={apptSearch} onChange={(e) => setApptSearch(e.target.value)} placeholder="Search reference, name, phone..." className="px-4 py-2 border border-[#DFD5CA] text-sm w-full sm:w-72" />
                <select value={apptStatusFilter} onChange={(e) => setApptStatusFilter(e.target.value)} className="px-4 py-2 border border-[#DFD5CA] text-sm">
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
                        <td className="py-3 pr-3 font-medium">{a.publicRef}</td>
                        <td className="py-3 pr-3">
                          <p>{a.customer.fullName}</p>
                          <p className="text-xs text-[#75675E]">{a.customer.phone}</p>
                        </td>
                        <td className="py-3 pr-3 text-xs">{a.items.map((i) => i.serviceNameSnap).join(", ")}</td>
                        <td className="py-3 pr-3 text-xs text-[#75675E]">
                          {new Date(a.startAt).toLocaleString("en-US", { timeZone: "America/New_York", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit" })}
                        </td>
                        <td className="py-3 pr-3">
                          <select value={a.status} onChange={(e) => updateAppointment(a.id, { status: e.target.value })} className="px-2 py-1 border border-[#DFD5CA] text-xs">
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="CHECKED_IN">Checked In</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="NO_SHOW">No Show</option>
                          </select>
                        </td>
                        <td className="py-3">
                          <select value={a.payments[0]?.status ?? "UNPAID"} onChange={(e) => updateAppointment(a.id, { paymentStatus: e.target.value, paymentMethod: "CASH" })} className="px-2 py-1 border border-[#DFD5CA] text-xs">
                            <option value="UNPAID">Unpaid</option>
                            <option value="PAID">Paid</option>
                            <option value="PARTIALLY_PAID">Partially Paid</option>
                            <option value="REFUNDED">Refunded</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                    {appointments.length === 0 && (
                      <tr><td colSpan={6} className="py-6 text-center text-[#75675E]">No appointments found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SERVICES */}
          {tab === "services" && (
            <ServicesManagerPanel
              categories={categories as unknown as AdminCategoryGroup[]}
              staff={staff}
              resources={settingsData?.resources ?? []}
              mediaLibrary={cmsData?.media ?? []}
              onRefresh={loadAll}
              onNotice={setNotice}
            />
          )}

          {/* STAFF */}
          {tab === "staff" && (
            <div className="bg-white border border-[#DFD5CA] p-6 space-y-6 text-[#49260F]">
              <form onSubmit={handleAddStaff} className="flex flex-wrap gap-3">
                <input required placeholder="Specialist Full Name" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
                <input required placeholder="Title" value={newStaffTitle} onChange={(e) => setNewStaffTitle(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
                <button type="submit" className="px-5 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">Add Approved Specialist</button>
              </form>
              <div className="divide-y divide-[#DFD5CA]">
                {staff.map((m) => (
                  <div key={m.id} className="py-3 flex justify-between text-sm">
                    <div>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-[#75675E]">{m.title ?? "Specialist"}</p>
                    </div>
                    <span className="text-xs">{m.isActive && m.isApproved ? "Active & Approved" : "Inactive"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === "customers" && (
            <div className="bg-white border border-[#DFD5CA] p-6 space-y-4 text-[#49260F]">
              <input type="search" value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search customers..." className="px-4 py-2 border border-[#DFD5CA] text-sm w-full sm:w-80" />
              <div className="divide-y divide-[#DFD5CA]">
                {customers.map((c) => (
                  <div key={c.id} className="py-3 flex flex-wrap justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">{c.fullName}</p>
                      <p className="text-xs text-[#75675E]">{c.phone} · {c.email}</p>
                    </div>
                    <p className="text-xs text-[#75675E]">Cancellations: {c.cancelCount} · No-Shows: {c.noShowCount}</p>
                  </div>
                ))}
                {customers.length === 0 && <p className="py-4 text-sm text-[#75675E]">No customer records yet.</p>}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS CENTER */}
          {tab === "notifications" && (
            <div className="bg-white border border-[#DFD5CA] p-6 space-y-4 text-[#49260F]">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl">Notification Center ({unreadCount} Unread)</h2>
                <button type="button" onClick={() => markNotification("mark_all_read")} className="px-4 py-2 border border-[#49260F] text-xs uppercase tracking-[0.14em]">
                  Mark All Read
                </button>
              </div>
              <div className="divide-y divide-[#DFD5CA]">
                {notifications.map((n) => (
                  <div key={n.id} className={`py-3 flex flex-wrap justify-between gap-3 text-sm ${n.isRead ? "opacity-70" : "bg-[#F9F6F0]/60 px-2"}`}>
                    <div>
                      <p className="font-medium">{n.title} <span className="text-[10px] uppercase tracking-[0.14em] text-[#C9974D]">[{n.category}]</span></p>
                      <p className="text-xs text-[#75675E]">{n.message}</p>
                      <p className="text-[10px] text-[#75675E] mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex gap-2 h-fit">
                      {!n.isRead && (
                        <button type="button" onClick={() => markNotification("mark_read", n.id)} className="px-2.5 py-1 border border-[#DFD5CA] text-xs">
                          Read
                        </button>
                      )}
                      <button type="button" onClick={() => markNotification("archive", n.id)} className="px-2.5 py-1 border border-[#DFD5CA] text-xs">
                        Archive
                      </button>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && <p className="py-4 text-sm text-[#75675E]">No active notifications.</p>}
              </div>
            </div>
          )}

          {/* CMS / MARKETING MODULES */}
          {(tab === "cms" || tab === "media" || tab === "articles" || tab === "reviews" || tab === "enquiries" || tab === "promotions" || tab === "seo") && (
            <CmsModulesPanel activeTab={tab} data={cmsData} onRefresh={loadAll} onNotice={setNotice} />
          )}

          {/* USERS & SECURITY */}
          {(tab === "users" || tab === "security") && (
            <SystemSecurityPanel activeTab={tab} data={usersData} onRefresh={loadAll} onNotice={setNotice} />
          )}

          {/* SETTINGS, HOURS, SEATS */}
          {tab === "settings" && settingsData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[#49260F]">
              <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
                <h2 className="font-serif text-2xl">Online Booking &amp; Hours</h2>
                {settingsData.settings && (
                  <div className="flex items-center justify-between p-4 bg-[#F9F6F0] border border-[#DFD5CA]">
                    <div>
                      <p className="font-medium">Public Online Booking</p>
                      <p className="text-xs text-[#75675E]">Enable or pause self-service bookings.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePublicBooking(!settingsData.settings!.publicBookingEnabled)}
                      className={`px-4 py-2 text-xs uppercase tracking-[0.14em] ${settingsData.settings.publicBookingEnabled ? "bg-emerald-700 text-white" : "bg-[#49260F] text-[#F9F6F0]"}`}
                    >
                      {settingsData.settings.publicBookingEnabled ? "Enabled" : "Disabled"}
                    </button>
                  </div>
                )}
                <ul className="divide-y divide-[#DFD5CA] text-xs">
                  {settingsData.hours.map((h) => (
                    <li key={h.dayOfWeek} className="py-2 flex justify-between">
                      <span className="font-medium">{WEEKDAYS[h.dayOfWeek]}</span>
                      <span className="text-[#75675E]">{h.isOpen ? `${h.openTime} – ${h.closeTime}` : "Closed"}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
                <h2 className="font-serif text-2xl">Holidays &amp; Salon Seats</h2>
                <form onSubmit={addHoliday} className="flex flex-wrap gap-2">
                  <input required placeholder="Holiday Name" value={holidayName} onChange={(e) => setHolidayName(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm flex-1" />
                  <input required type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
                  <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs">Add</button>
                </form>
                <form onSubmit={addResource} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#DFD5CA]">
                  <input required placeholder="Seat / Room Name" value={resourceName} onChange={(e) => setResourceName(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm sm:col-span-2" />
                  <input required type="number" min={1} max={50} value={resourceCapacity} onChange={(e) => setResourceCapacity(Number(e.target.value))} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
                  <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs">Save Seat</button>
                </form>
                <ul className="divide-y divide-[#DFD5CA] text-xs">
                  {settingsData.resources.map((r) => (
                    <li key={r.id} className="py-2 flex justify-between">
                      <span>{r.name} ({r.type})</span>
                      <span className="text-[#75675E]">Capacity: {r.capacity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
