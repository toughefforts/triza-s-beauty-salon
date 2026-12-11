"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

export interface AdminServiceItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  priceCents: number | null;
  priceType: "FIXED" | "STARTING_AT" | "CONSULTATION";
  durationMinutes: number | null;
  prepBufferMinutes: number;
  cleanupBufferMinutes: number;
  isActive: boolean;
  isDraft: boolean;
  onlineBookingEnabled: boolean;
  consultationRequired: boolean;
  sortOrder: number;
  updatedAt: string;
  staffLinks: { staffId: string; staff: { id: string; name: string } }[];
  resourceLinks: { resourceId: string; resource: { id: string; name: string } }[];
  _count?: { appointmentItems: number };
}

export interface AdminCategoryGroup {
  id: string;
  name: string;
  slug: string;
  services: AdminServiceItem[];
}

interface Props {
  categories: AdminCategoryGroup[];
  staff: { id: string; name: string; title: string | null }[];
  resources: { id: string; name: string; type: string; capacity: number }[];
  mediaLibrary: { id: string; title: string; url: string; altText: string }[];
  onRefresh: () => void;
  onNotice: (msg: string) => void;
}

export function ServicesManagerPanel({
  categories,
  staff,
  resources,
  mediaLibrary,
  onRefresh,
  onNotice,
}: Props) {
  const [viewMode, setViewMode] = useState<"grid" | "table">(() => {
    if (typeof window !== "undefined") {
      return (window.sessionStorage.getItem("tbs_admin_svc_view") as "grid" | "table") || "grid";
    }
    return "grid";
  });
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"order" | "name" | "price" | "duration" | "updated">("order");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPercent, setBulkPercent] = useState<number>(10);

  // Drawer & preview state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminServiceItem | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [priceDollars, setPriceDollars] = useState<string>("");
  const [priceType, setPriceType] = useState<"FIXED" | "STARTING_AT" | "CONSULTATION">("FIXED");
  const [durationMinutes, setDurationMinutes] = useState<string>("45");
  const [prepBufferMinutes, setPrepBufferMinutes] = useState<number>(0);
  const [cleanupBufferMinutes, setCleanupBufferMinutes] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);
  const [isDraft, setIsDraft] = useState(false);
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(true);
  const [consultationRequired, setConsultationRequired] = useState(false);
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [assignedStaffIds, setAssignedStaffIds] = useState<string[]>([]);
  const [assignedResourceIds, setAssignedResourceIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const allServices = useMemo(() => {
    return categories.flatMap((c) =>
      c.services.map((s) => ({ ...s, categoryName: c.name }))
    );
  }, [categories]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allServices
      .filter((s) => {
        if (catFilter !== "all" && s.categoryId !== catFilter) return false;
        if (statusFilter === "online" && !s.onlineBookingEnabled) return false;
        if (statusFilter === "active" && (!s.isActive || s.isDraft)) return false;
        if (statusFilter === "inactive" && s.isActive && !s.isDraft) return false;
        if (
          statusFilter === "incomplete" &&
          s.imageUrl &&
          s.priceCents !== null &&
          s.durationMinutes !== null &&
          s.staffLinks.length > 0
        ) {
          return false;
        }
        if (q && !s.name.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "price") return (a.priceCents ?? 0) - (b.priceCents ?? 0);
        if (sortBy === "duration") return (a.durationMinutes ?? 0) - (b.durationMinutes ?? 0);
        if (sortBy === "updated") return b.updatedAt.localeCompare(a.updatedAt);
        return a.sortOrder - b.sortOrder;
      });
  }, [allServices, catFilter, statusFilter, search, sortBy]);

  function switchView(mode: "grid" | "table") {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("tbs_admin_svc_view", mode);
    }
  }

  function openCreateDrawer() {
    setEditingId(null);
    setName("");
    setSlug("");
    setCategoryId(categories[0]?.id ?? "");
    setDescription("");
    setImageUrl("");
    setPriceDollars("");
    setPriceType("FIXED");
    setDurationMinutes("45");
    setPrepBufferMinutes(0);
    setCleanupBufferMinutes(0);
    setIsActive(true);
    setIsDraft(false);
    setOnlineBookingEnabled(true);
    setConsultationRequired(false);
    setSortOrder(allServices.length + 1);
    setAssignedStaffIds(staff.map((st) => st.id));
    setAssignedResourceIds([]);
    setDirty(false);
    setDrawerOpen(true);
  }

  function openEditDrawer(svc: AdminServiceItem) {
    setEditingId(svc.id);
    setName(svc.name);
    setSlug(svc.slug);
    setCategoryId(svc.categoryId);
    setDescription(svc.description);
    setImageUrl(svc.imageUrl ?? "");
    setPriceDollars(svc.priceCents !== null ? (svc.priceCents / 100).toFixed(2) : "");
    setPriceType(svc.priceType);
    setDurationMinutes(svc.durationMinutes !== null ? String(svc.durationMinutes) : "");
    setPrepBufferMinutes(svc.prepBufferMinutes);
    setCleanupBufferMinutes(svc.cleanupBufferMinutes);
    setIsActive(svc.isActive);
    setIsDraft(svc.isDraft);
    setOnlineBookingEnabled(svc.onlineBookingEnabled);
    setConsultationRequired(svc.consultationRequired);
    setSortOrder(svc.sortOrder);
    setAssignedStaffIds(svc.staffLinks.map((l) => l.staffId));
    setAssignedResourceIds(svc.resourceLinks.map((r) => r.resourceId));
    setDirty(false);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    if (dirty && !window.confirm("You have unsaved changes. Discard and close?")) return;
    setDrawerOpen(false);
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", name || file.name);
      form.append("altText", name ? `${name} at Triza's Beauty Salon` : "Salon service image");
      form.append("category", "Services");

      const res = await fetch("/api/admin/media/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        onNotice(data.error ?? "Upload failed.");
        return;
      }
      setImageUrl(data.asset.url);
      setDirty(true);
      onNotice("Image uploaded and optimized to WebP.");
      onRefresh();
    } catch {
      onNotice("Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveService(saveAsDraft = false) {
    if (!name.trim() || !categoryId) {
      onNotice("Service name and category are required.");
      return;
    }
    setSaving(true);
    try {
      const computedSlug =
        slug.trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
      const parsedPriceCents =
        priceDollars.trim() !== "" && !Number.isNaN(Number(priceDollars))
          ? Math.round(Number(priceDollars) * 100)
          : null;
      const parsedDuration =
        durationMinutes.trim() !== "" && !Number.isNaN(Number(durationMinutes))
          ? Number(durationMinutes)
          : null;

      const payload = {
        ...(editingId ? { id: editingId } : { type: "service" }),
        categoryId,
        name: name.trim(),
        slug: computedSlug,
        description: description.trim(),
        imageUrl: imageUrl.trim() || null,
        priceCents: parsedPriceCents,
        priceType,
        durationMinutes: parsedDuration,
        prepBufferMinutes: Number(prepBufferMinutes),
        cleanupBufferMinutes: Number(cleanupBufferMinutes),
        isActive: saveAsDraft ? false : isActive,
        isDraft: saveAsDraft ? true : isDraft,
        onlineBookingEnabled: saveAsDraft ? false : onlineBookingEnabled,
        consultationRequired,
        sortOrder: Number(sortOrder),
        staffIds: assignedStaffIds,
        resourceIds: assignedResourceIds,
      };

      const res = await fetch("/api/admin/services", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice(data.error ?? "Could not save service.");
        return;
      }
      setDirty(false);
      setDrawerOpen(false);
      onNotice(editingId ? `Updated "${name}".` : `Created "${name}".`);
      onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(id: string) {
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "duplicate", sourceServiceId: id }),
    });
    if (res.ok) {
      onNotice("Service duplicated as draft.");
      onRefresh();
    }
  }

  async function handleArchive(svc: AdminServiceItem) {
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: svc.id,
        isActive: false,
        isDraft: true,
        onlineBookingEnabled: false,
      }),
    });
    if (res.ok) {
      setDeleteTarget(null);
      onNotice(`Archived "${svc.name}". Historical appointments remain intact.`);
      onRefresh();
    }
  }

  async function handlePermanentDelete(svc: AdminServiceItem) {
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(svc.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      onNotice(data.error ?? "Could not delete service.");
      return;
    }
    setDeleteTarget(null);
    onNotice(`Deleted "${svc.name}".`);
    onRefresh();
  }

  async function runBulkAction(
    bulkAction: "activate" | "deactivate" | "archive" | "enable_online" | "disable_online" | "price_percent"
  ) {
    if (selectedIds.length === 0) return;
    if (
      bulkAction === "price_percent" &&
      !window.confirm(`Adjust prices by ${bulkPercent > 0 ? "+" : ""}${bulkPercent}% for ${selectedIds.length} service(s)?`)
    ) {
      return;
    }
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "bulk",
        bulkAction,
        serviceIds: selectedIds,
        percentDelta: bulkAction === "price_percent" ? bulkPercent : undefined,
      }),
    });
    if (res.ok) {
      onNotice(`Updated ${selectedIds.length} service(s).`);
      setSelectedIds([]);
      onRefresh();
    }
  }

  const totalOccupiedMin =
    (Number(durationMinutes) || 0) + Number(prepBufferMinutes || 0) + Number(cleanupBufferMinutes || 0);

  return (
    <div className="space-y-5 text-[#49260F]">
      {/* Toolbar */}
      <div className="bg-white border border-[#DFD5CA] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl">Service Catalog &amp; Pricing</h1>
            <p className="text-xs text-[#75675E]">
              {allServices.length} total services · Changes sync automatically with the public booking system.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchView("grid")}
              aria-label="Grid view"
              className={`p-2 border ${viewMode === "grid" ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]" : "border-[#DFD5CA]"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => switchView("table")}
              aria-label="Table view"
              className={`p-2 border ${viewMode === "table" ? "bg-[#49260F] text-[#F9F6F0] border-[#49260F]" : "border-[#DFD5CA]"}`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Service
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-[#75675E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="w-full pl-9 pr-3 py-2 border border-[#DFD5CA] bg-[#F9F6F0] text-sm"
            />
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm">
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm">
            <option value="all">All Statuses</option>
            <option value="online">Online Bookable</option>
            <option value="active">Active</option>
            <option value="inactive">Draft / Archived</option>
            <option value="incomplete">Incomplete Setup</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="px-3 py-2 border border-[#DFD5CA] text-sm">
            <option value="order">Sort: Display Order</option>
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Price</option>
            <option value="duration">Sort: Duration</option>
            <option value="updated">Sort: Recently Updated</option>
          </select>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="p-3 bg-[#F9F6F0] border border-[#C9974D] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-medium">{selectedIds.length} service(s) selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => runBulkAction("activate")} className="px-3 py-1.5 bg-white border border-[#DFD5CA]">Activate</button>
              <button type="button" onClick={() => runBulkAction("enable_online")} className="px-3 py-1.5 bg-white border border-[#DFD5CA]">Enable Online</button>
              <button type="button" onClick={() => runBulkAction("disable_online")} className="px-3 py-1.5 bg-white border border-[#DFD5CA]">Disable Online</button>
              <button type="button" onClick={() => runBulkAction("archive")} className="px-3 py-1.5 bg-white border border-[#DFD5CA]">Archive</button>
              <div className="flex items-center gap-1">
                <input type="number" value={bulkPercent} onChange={(e) => setBulkPercent(Number(e.target.value))} className="w-16 px-2 py-1 border border-[#DFD5CA] bg-white" />
                <button type="button" onClick={() => runBulkAction("price_percent")} className="px-3 py-1.5 bg-[#49260F] text-[#F9F6F0]">
                  % Price Adjust
                </button>
              </div>
              <button type="button" onClick={() => setSelectedIds([])} className="underline text-[#75675E]">Clear</button>
            </div>
          </div>
        )}
      </div>

      {/* GRID VIEW */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredServices.map((svc) => {
            const isSelected = selectedIds.includes(svc.id);
            const missingFields = [
              !svc.imageUrl && "image",
              svc.priceCents === null && "price",
              svc.durationMinutes === null && "duration",
              svc.staffLinks.length === 0 && "specialist",
            ].filter(Boolean);

            return (
              <div
                key={svc.id}
                className={`bg-white border transition-colors flex flex-col justify-between ${
                  isSelected ? "border-[#49260F] ring-1 ring-[#49260F]" : "border-[#DFD5CA]"
                }`}
              >
                <div>
                  <div className="relative h-44 bg-[#F9F6F0] border-b border-[#DFD5CA] overflow-hidden">
                    {svc.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewImage({ url: svc.imageUrl!, title: svc.name })}
                        className="w-full h-full block group cursor-zoom-in"
                      >
                        <img src={svc.imageUrl} alt={svc.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </button>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#75675E]">
                        No Service Image
                      </div>
                    )}
                    <label className="absolute top-3 left-3 bg-white/95 border border-[#DFD5CA] p-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, svc.id] : prev.filter((id) => id !== svc.id)
                          )
                        }
                        className="accent-[#49260F]"
                      />
                    </label>
                    <span className="absolute top-3 right-3 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] bg-white/95 border border-[#DFD5CA]">
                      {svc.onlineBookingEnabled ? "Online Bookable" : svc.isDraft ? "Draft" : "Consultation"}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#C9974D]">{svc.categoryName}</p>
                    <h3 className="font-serif text-xl">{svc.name}</h3>
                    <p className="text-xs text-[#75675E] line-clamp-2">{svc.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs pt-1">
                      <span className="font-semibold">
                        {svc.priceCents !== null
                          ? `${svc.priceType === "STARTING_AT" ? "From " : ""}$${(svc.priceCents / 100).toFixed(2)}`
                          : "Consultation"}
                      </span>
                      <span className="text-[#75675E]">{svc.durationMinutes ? `${svc.durationMinutes} min` : "Unset duration"}</span>
                      <span className="text-[#75675E]">{svc.staffLinks.length} specialist(s)</span>
                    </div>
                    {missingFields.length > 0 && (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        Missing: {missingFields.join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-[#DFD5CA] bg-[#F9F6F0]/50 flex items-center justify-between gap-2 text-xs">
                  <button type="button" onClick={() => openEditDrawer(svc)} className="inline-flex items-center gap-1 font-medium hover:underline">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => handleDuplicate(svc.id)} title="Duplicate" className="text-[#75675E] hover:text-[#49260F]">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(svc)} title="Archive or Delete" className="text-[#9E3F32] hover:underline">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white border border-[#DFD5CA] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DFD5CA] bg-[#F9F6F0] text-[10px] uppercase tracking-[0.14em] text-[#75675E]">
              <tr>
                <th className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.length > 0 && selectedIds.length === filteredServices.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredServices.map((s) => s.id) : [])
                    }
                    className="accent-[#49260F]"
                  />
                </th>
                <th className="p-3">Service</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Specialists</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFD5CA]">
              {filteredServices.map((svc) => (
                <tr key={svc.id} className="hover:bg-[#F9F6F0]/40">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(svc.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, svc.id] : prev.filter((id) => id !== svc.id)
                        )
                      }
                      className="accent-[#49260F]"
                    />
                  </td>
                  <td className="p-3 flex items-center gap-3">
                    {svc.imageUrl ? (
                      <img
                        src={svc.imageUrl}
                        alt={svc.name}
                        onClick={() => setPreviewImage({ url: svc.imageUrl!, title: svc.name })}
                        className="w-11 h-11 object-cover border border-[#DFD5CA] cursor-zoom-in shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 bg-[#F9F6F0] border border-[#DFD5CA] shrink-0" />
                    )}
                    <span className="font-medium">{svc.name}</span>
                  </td>
                  <td className="p-3 text-xs text-[#75675E]">{svc.categoryName}</td>
                  <td className="p-3 text-xs">
                    {svc.priceCents !== null ? `$${(svc.priceCents / 100).toFixed(2)}` : "Consultation"}
                  </td>
                  <td className="p-3 text-xs">{svc.durationMinutes ? `${svc.durationMinutes}m` : "—"}</td>
                  <td className="p-3 text-xs">{svc.staffLinks.length}</td>
                  <td className="p-3 text-xs">
                    {svc.onlineBookingEnabled ? "Online Bookable" : svc.isDraft ? "Draft" : "Consultation"}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 text-xs">
                      <button type="button" onClick={() => openEditDrawer(svc)} className="underline">Edit</button>
                      <button type="button" onClick={() => handleDuplicate(svc.id)} className="text-[#75675E] underline">Copy</button>
                      <button type="button" onClick={() => setDeleteTarget(svc)} className="text-[#9E3F32] underline">Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SIDE DRAWER FOR ADD / EDIT SERVICE */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-2xl h-full overflow-y-auto p-6 md:p-8 space-y-6 border-l border-[#DFD5CA]">
            <div className="flex items-center justify-between border-b border-[#DFD5CA] pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#C9974D]">
                  {editingId ? "Edit Service" : "Create New Service"}
                </p>
                <h2 className="font-serif text-2xl">{name || "Untitled Service"}</h2>
              </div>
              <button type="button" onClick={closeDrawer} className="p-2 border border-[#DFD5CA]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 text-sm">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs uppercase tracking-[0.12em]">
                  <span>Service Name *</span>
                  <input
                    value={name}
                    onChange={(e) => { setName(e.target.value); setDirty(true); }}
                    className="w-full px-3 py-2 border border-[#DFD5CA] text-sm normal-case tracking-normal"
                  />
                </label>
                <label className="space-y-1 text-xs uppercase tracking-[0.12em]">
                  <span>Category *</span>
                  <select
                    value={categoryId}
                    onChange={(e) => { setCategoryId(e.target.value); setDirty(true); }}
                    className="w-full px-3 py-2 border border-[#DFD5CA] text-sm normal-case tracking-normal"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs uppercase tracking-[0.12em] sm:col-span-2">
                  <span>Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => { setDescription(e.target.value); setDirty(true); }}
                    className="w-full px-3 py-2 border border-[#DFD5CA] text-sm normal-case tracking-normal"
                  />
                </label>
              </div>

              {/* Pricing & Buffers */}
              <div className="p-4 bg-[#F9F6F0] border border-[#DFD5CA] space-y-3">
                <p className="text-xs uppercase tracking-[0.14em] font-semibold">Pricing &amp; Duration</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs">
                    <span>Price ($)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 25.00"
                      value={priceDollars}
                      onChange={(e) => { setPriceDollars(e.target.value); setDirty(true); }}
                      className="w-full px-2.5 py-2 border border-[#DFD5CA] bg-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span>Price Type</span>
                    <select
                      value={priceType}
                      onChange={(e) => { setPriceType(e.target.value as typeof priceType); setDirty(true); }}
                      className="w-full px-2 py-2 border border-[#DFD5CA] bg-white"
                    >
                      <option value="FIXED">Fixed</option>
                      <option value="STARTING_AT">Starting At</option>
                      <option value="CONSULTATION">Consultation</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span>Duration (min)</span>
                    <input
                      type="number"
                      min="5"
                      max="480"
                      value={durationMinutes}
                      onChange={(e) => { setDurationMinutes(e.target.value); setDirty(true); }}
                      className="w-full px-2.5 py-2 border border-[#DFD5CA] bg-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span>Sort Order</span>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => { setSortOrder(Number(e.target.value)); setDirty(true); }}
                      className="w-full px-2.5 py-2 border border-[#DFD5CA] bg-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span>Prep Buffer (m)</span>
                    <input
                      type="number"
                      min="0"
                      value={prepBufferMinutes}
                      onChange={(e) => { setPrepBufferMinutes(Number(e.target.value)); setDirty(true); }}
                      className="w-full px-2.5 py-2 border border-[#DFD5CA] bg-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span>Cleanup Buffer (m)</span>
                    <input
                      type="number"
                      min="0"
                      value={cleanupBufferMinutes}
                      onChange={(e) => { setCleanupBufferMinutes(Number(e.target.value)); setDirty(true); }}
                      className="w-full px-2.5 py-2 border border-[#DFD5CA] bg-white"
                    />
                  </label>
                  <div className="col-span-2 flex items-end pb-2 text-xs text-[#75675E]">
                    Total occupied block: <strong className="ml-1 text-[#49260F]">{totalOccupiedMin} min</strong>
                  </div>
                </div>
              </div>

              {/* Service Image Upload & Media Picker */}
              <div className="p-4 border border-[#DFD5CA] space-y-3">
                <p className="text-xs uppercase tracking-[0.14em] font-semibold">Service Photography</p>
                <div className="flex flex-wrap items-center gap-4">
                  {imageUrl ? (
                    <img src={imageUrl} alt={name} className="w-24 h-24 object-cover border border-[#DFD5CA]" />
                  ) : (
                    <div className="w-24 h-24 bg-[#F9F6F0] border border-[#DFD5CA] flex items-center justify-center text-[10px] text-[#75675E]">
                      No Image
                    </div>
                  )}
                  <div className="space-y-2 flex-1 min-w-[200px]">
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#49260F] text-xs uppercase tracking-[0.12em] cursor-pointer hover:bg-[#49260F] hover:text-[#F9F6F0]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? "Uploading & Optimizing..." : "Upload Image"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file);
                        }}
                      />
                    </label>
                    {mediaLibrary.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            setImageUrl(e.target.value);
                            setDirty(true);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 border border-[#DFD5CA] text-xs"
                      >
                        <option value="">Or choose from Media Library...</option>
                        {mediaLibrary.map((m) => (
                          <option key={m.id} value={m.url}>{m.title}</option>
                        ))}
                      </select>
                    )}
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => { setImageUrl(""); setDirty(true); }}
                        className="text-xs text-[#9E3F32] underline"
                      >
                        Remove Image
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Specialists & Resources */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 border border-[#DFD5CA] space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] font-semibold">Eligible Specialists</p>
                  {staff.map((st) => (
                    <label key={st.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignedStaffIds.includes(st.id)}
                        onChange={(e) => {
                          setDirty(true);
                          setAssignedStaffIds((prev) =>
                            e.target.checked ? [...prev, st.id] : prev.filter((id) => id !== st.id)
                          );
                        }}
                        className="accent-[#49260F]"
                      />
                      <span>{st.name}</span>
                    </label>
                  ))}
                </div>
                <div className="p-4 border border-[#DFD5CA] space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] font-semibold">Required Seats / Resources</p>
                  {resources.map((r) => (
                    <label key={r.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignedResourceIds.includes(r.id)}
                        onChange={(e) => {
                          setDirty(true);
                          setAssignedResourceIds((prev) =>
                            e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id)
                          );
                        }}
                        className="accent-[#49260F]"
                      />
                      <span>{r.name} (Cap: {r.capacity})</span>
                    </label>
                  ))}
                  {resources.length === 0 && (
                    <p className="text-xs text-[#75675E]">No tracked resources configured.</p>
                  )}
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap gap-4 text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isActive} onChange={(e) => { setIsActive(e.target.checked); setDirty(true); }} className="accent-[#49260F]" />
                  <span>Active</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={onlineBookingEnabled} onChange={(e) => { setOnlineBookingEnabled(e.target.checked); setDirty(true); }} className="accent-[#49260F]" />
                  <span>Online Booking Enabled</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={consultationRequired} onChange={(e) => { setConsultationRequired(e.target.checked); setDirty(true); }} className="accent-[#49260F]" />
                  <span>Consultation Required</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DFD5CA] flex flex-wrap justify-between gap-2">
              <button type="button" onClick={closeDrawer} className="px-4 py-2.5 border border-[#DFD5CA] text-xs uppercase tracking-[0.14em]">
                Cancel
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveService(true)}
                  className="px-4 py-2.5 border border-[#49260F] text-xs uppercase tracking-[0.14em]"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveService(false)}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
                >
                  <Check className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE LIGHTBOX PREVIEW */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="bg-white p-4 max-w-2xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <p className="font-serif text-xl">{previewImage.title}</p>
              <button type="button" onClick={() => setPreviewImage(null)}><X className="h-5 w-5" /></button>
            </div>
            <img src={previewImage.url} alt={previewImage.title} className="w-full max-h-[70vh] object-contain bg-[#F9F6F0]" />
          </div>
        </div>
      )}

      {/* SAFE DELETE / ARCHIVE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DFD5CA] max-w-md w-full p-6 space-y-4">
            <h3 className="font-serif text-2xl">Archive or Delete Service</h3>
            <div className="flex items-center gap-3 p-3 bg-[#F9F6F0] border border-[#DFD5CA]">
              {deleteTarget.imageUrl && (
                <img src={deleteTarget.imageUrl} alt={deleteTarget.name} className="w-12 h-12 object-cover" />
              )}
              <div>
                <p className="font-medium text-sm">{deleteTarget.name}</p>
                <p className="text-xs text-[#75675E]">
                  Referenced by {deleteTarget._count?.appointmentItems ?? 0} appointment(s)
                </p>
              </div>
            </div>
            <p className="text-xs text-[#75675E] leading-relaxed">
              Archiving hides this service from public booking while preserving all customer appointment history and financial records. Permanent deletion is only permitted when zero appointments reference it.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-[#DFD5CA] text-xs">
                Cancel
              </button>
              <button type="button" onClick={() => handleArchive(deleteTarget)} className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs">
                Archive Service
              </button>
              {(deleteTarget._count?.appointmentItems ?? 0) === 0 && (
                <button type="button" onClick={() => handlePermanentDelete(deleteTarget)} className="px-4 py-2 border border-[#9E3F32] text-[#9E3F32] text-xs">
                  Delete Permanently
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
