"use client";

import { useState } from "react";

export interface CmsDataPayload {
  blocks: {
    id: string;
    sectionKey: string;
    title: string;
    contentJson: string;
    status: string;
    version: number;
    updatedAt: string;
  }[];
  media: {
    id: string;
    filename: string;
    url: string;
    title: string;
    altText: string;
    category: string;
    isFeatured: boolean;
    isPublished: boolean;
  }[];
  articles: {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    contentHtml: string;
    category: string;
    status: string;
    authorName: string;
    updatedAt: string;
  }[];
  reviews: {
    id: string;
    authorName: string;
    source: string;
    rating: number;
    quote: string;
    isPublished: boolean;
    isFeatured: boolean;
    adminReply: string | null;
  }[];
  enquiries: {
    id: string;
    type: string;
    name: string;
    email: string;
    phone: string;
    subject: string | null;
    message: string;
    status: string;
    internalNote: string | null;
    createdAt: string;
  }[];
  promotions: {
    id: string;
    code: string;
    title: string;
    description: string;
    discountType: string;
    discountValue: number;
    usedCount: number;
    maxRedemptions: number | null;
    isActive: boolean;
  }[];
  seo: {
    id: string;
    path: string;
    title: string;
    description: string;
    noIndex: boolean;
  }[];
}

interface Props {
  activeTab: "cms" | "media" | "articles" | "reviews" | "enquiries" | "promotions" | "seo";
  data: CmsDataPayload | null;
  onRefresh: () => void;
  onNotice: (msg: string) => void;
}

export function CmsModulesPanel({ activeTab, data, onRefresh, onNotice }: Props) {
  // Content block state
  const [sectionKey, setSectionKey] = useState("hero");
  const [blockTitle, setBlockTitle] = useState("Homepage Hero");
  const [blockJson, setBlockJson] = useState('{"headline":"Beauty, Refined. Confidence, Redefined."}');

  // Media state
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const [mediaCategory, setMediaCategory] = useState("Gallery");

  // Article state
  const [artTitle, setArtTitle] = useState("");
  const [artSlug, setArtSlug] = useState("");
  const [artExcerpt, setArtExcerpt] = useState("");
  const [artHtml, setArtHtml] = useState("<p>Write your Beauty Journal editorial here...</p>");
  const [artStatus, setArtStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");

  // Review state
  const [revAuthor, setRevAuthor] = useState("");
  const [revQuote, setRevQuote] = useState("");
  const [revRating, setRevRating] = useState(5);

  // Promotion state
  const [promoCode, setPromoCode] = useState("");
  const [promoTitle, setPromoTitle] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoType, setPromoType] = useState<"PERCENT" | "FIXED_CENTS">("PERCENT");
  const [promoValue, setPromoValue] = useState(10);

  // SEO state
  const [seoPath, setSeoPath] = useState("/");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");

  async function postCms(payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      onNotice(json.error ?? "Failed to save.");
      return;
    }
    onNotice(successMsg);
    onRefresh();
  }

  if (!data) {
    return <div className="bg-white border border-[#DFD5CA] p-8 text-sm text-[#75675E]">Loading module data...</div>;
  }

  if (activeTab === "cms") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postCms(
              { module: "content", sectionKey, title: blockTitle, contentJson: blockJson, status: "PUBLISHED" },
              "Website content block saved with version revision."
            );
          }}
          className="bg-white border border-[#DFD5CA] p-6 space-y-4"
        >
          <h2 className="font-serif text-2xl text-[#49260F]">Website Content Editor</h2>
          <select
            value={sectionKey}
            onChange={(e) => setSectionKey(e.target.value)}
            className="w-full px-3 py-2 border border-[#DFD5CA] text-sm"
          >
            <option value="hero">Homepage Hero</option>
            <option value="about">About Page</option>
            <option value="contact">Contact Information</option>
            <option value="footer">Footer Details</option>
            <option value="intro">Intro Animation Settings</option>
          </select>
          <input
            required
            value={blockTitle}
            onChange={(e) => setBlockTitle(e.target.value)}
            placeholder="Section Title"
            className="w-full px-3 py-2 border border-[#DFD5CA] text-sm"
          />
          <textarea
            required
            rows={5}
            value={blockJson}
            onChange={(e) => setBlockJson(e.target.value)}
            className="w-full px-3 py-2 border border-[#DFD5CA] text-xs font-mono"
          />
          <button type="submit" className="px-5 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">
            Publish Content Block
          </button>
        </form>

        <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
          <h3 className="font-serif text-2xl text-[#49260F]">Saved Content Revisions</h3>
          <ul className="divide-y divide-[#DFD5CA] text-sm">
            {data.blocks.map((b) => (
              <li key={b.id} className="py-3 flex justify-between gap-2">
                <div>
                  <p className="font-medium text-[#49260F]">
                    {b.title} ({b.sectionKey})
                  </p>
                  <p className="text-xs text-[#75675E]">
                    v{b.version} · {b.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSectionKey(b.sectionKey);
                    setBlockTitle(b.title);
                    setBlockJson(b.contentJson);
                  }}
                  className="text-xs underline text-[#49260F]"
                >
                  Load
                </button>
              </li>
            ))}
            {data.blocks.length === 0 && (
              <li className="py-3 text-xs text-[#75675E]">No custom content overrides saved yet.</li>
            )}
          </ul>
        </div>
      </div>
    );
  }

  if (activeTab === "media") {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 space-y-6 text-[#49260F]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl">Gallery &amp; Media Library</h2>
            <p className="text-xs text-[#75675E]">
              Upload images (auto-optimized to WebP) or register existing salon assets.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em] cursor-pointer">
            <span>Upload Image File</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                form.append("title", mediaTitle || file.name);
                form.append("altText", mediaAlt || mediaTitle || "Triza's Beauty Salon");
                form.append("category", mediaCategory);
                const res = await fetch("/api/admin/media/upload", { method: "POST", body: form });
                const json = await res.json();
                if (!res.ok) {
                  onNotice(json.error ?? "Upload failed.");
                  return;
                }
                onNotice("Image uploaded and optimized to WebP.");
                setMediaTitle("");
                setMediaAlt("");
                onRefresh();
              }}
            />
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            postCms(
              {
                module: "media",
                filename: mediaUrl.split("/").pop() || "media.webp",
                url: mediaUrl,
                title: mediaTitle,
                altText: mediaAlt,
                category: mediaCategory,
                isPublished: true,
                isFeatured: false,
              },
              "Media asset registered."
            );
            setMediaTitle("");
            setMediaUrl("");
            setMediaAlt("");
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input required placeholder="Title" value={mediaTitle} onChange={(e) => setMediaTitle(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="/images/gallery/..." value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="SEO Alt Text" value={mediaAlt} onChange={(e) => setMediaAlt(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <button type="submit" className="px-4 py-2 border border-[#49260F] text-[#49260F] text-xs uppercase tracking-[0.14em]">
            Register Path
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.media.map((m) => (
            <div key={m.id} className="border border-[#DFD5CA] bg-[#F9F6F0]/40 overflow-hidden flex flex-col justify-between">
              <img src={m.url} alt={m.altText} className="w-full h-40 object-cover border-b border-[#DFD5CA]" />
              <div className="p-3 space-y-1 text-xs">
                <p className="font-medium text-[#49260F]">{m.title}</p>
                <p className="text-[#75675E] truncate">{m.url}</p>
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(m.url);
                      onNotice("Image URL copied.");
                    }}
                    className="underline text-[#49260F]"
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(`/api/admin/media/upload?id=${encodeURIComponent(m.id)}`, {
                        method: "DELETE",
                      });
                      const json = await res.json();
                      if (!res.ok) {
                        onNotice(json.error ?? "Cannot delete media.");
                        return;
                      }
                      onNotice("Media deleted.");
                      onRefresh();
                    }}
                    className="text-[#9E3F32] underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          {data.media.length === 0 && <p className="text-sm text-[#75675E]">No managed media records yet.</p>}
        </div>
      </div>
    );
  }

  if (activeTab === "articles") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postCms(
              {
                module: "article",
                title: artTitle,
                slug: artSlug,
                excerpt: artExcerpt,
                contentHtml: artHtml,
                status: artStatus,
              },
              "Article saved."
            );
            setArtTitle("");
            setArtSlug("");
            setArtExcerpt("");
          }}
          className="bg-white border border-[#DFD5CA] p-6 space-y-3"
        >
          <h2 className="font-serif text-2xl text-[#49260F]">Beauty Journal Editor</h2>
          <input required placeholder="Article Title" value={artTitle} onChange={(e) => setArtTitle(e.target.value)} className="w-full px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="url-slug" value={artSlug} onChange={(e) => setArtSlug(e.target.value)} className="w-full px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="Short Excerpt" value={artExcerpt} onChange={(e) => setArtExcerpt(e.target.value)} className="w-full px-3 py-2 border border-[#DFD5CA] text-sm" />
          <textarea rows={5} value={artHtml} onChange={(e) => setArtHtml(e.target.value)} className="w-full px-3 py-2 border border-[#DFD5CA] text-xs font-mono" />
          <div className="flex gap-3">
            <select value={artStatus} onChange={(e) => setArtStatus(e.target.value as "DRAFT" | "PUBLISHED")} className="px-3 py-2 border border-[#DFD5CA] text-sm">
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Publish</option>
            </select>
            <button type="submit" className="px-5 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">
              Save Article
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#DFD5CA] p-6 space-y-3">
          <h3 className="font-serif text-2xl text-[#49260F]">Managed Articles</h3>
          <ul className="divide-y divide-[#DFD5CA] text-sm">
            {data.articles.map((a) => (
              <li key={a.id} className="py-3 flex justify-between">
                <div>
                  <p className="font-medium text-[#49260F]">{a.title}</p>
                  <p className="text-xs text-[#75675E]">/{a.slug} · {a.status}</p>
                </div>
              </li>
            ))}
            {data.articles.length === 0 && <li className="py-3 text-xs text-[#75675E]">No database articles yet.</li>}
          </ul>
        </div>
      </div>
    );
  }

  if (activeTab === "reviews") {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 space-y-6">
        <h2 className="font-serif text-2xl text-[#49260F]">Verified Reviews &amp; Testimonials</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postCms(
              {
                module: "review",
                authorName: revAuthor,
                quote: revQuote,
                rating: Number(revRating),
                source: "FIRST_PARTY",
                isVerified: true,
                isPublished: true,
                isFeatured: false,
              },
              "Verified review saved."
            );
            setRevAuthor("");
            setRevQuote("");
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input required placeholder="Customer Name" value={revAuthor} onChange={(e) => setRevAuthor(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="Verified Quote" value={revQuote} onChange={(e) => setRevQuote(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm sm:col-span-2" />
          <div className="flex gap-2">
            <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="px-2 py-2 border border-[#DFD5CA] text-sm">
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r}★</option>
              ))}
            </select>
            <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em] flex-1">
              Add
            </button>
          </div>
        </form>
        <ul className="divide-y divide-[#DFD5CA] text-sm">
          {data.reviews.map((r) => (
            <li key={r.id} className="py-3 flex justify-between gap-4">
              <div>
                <p className="font-medium text-[#49260F]">{r.authorName} · {r.rating}★ ({r.source})</p>
                <p className="text-xs text-[#75675E] mt-1">{r.quote}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  postCms(
                    {
                      module: "review",
                      id: r.id,
                      authorName: r.authorName,
                      quote: r.quote,
                      rating: r.rating,
                      source: r.source as "FIRST_PARTY" | "GOOGLE" | "VERIFIED_CLIENT",
                      isVerified: true,
                      isPublished: !r.isPublished,
                      isFeatured: r.isFeatured,
                    },
                    `Review ${!r.isPublished ? "published" : "hidden"}.`
                  )
                }
                className="px-3 py-1 border border-[#DFD5CA] text-xs h-fit"
              >
                {r.isPublished ? "Published" : "Hidden"}
              </button>
            </li>
          ))}
          {data.reviews.length === 0 && <li className="py-3 text-xs text-[#75675E]">No stored reviews yet.</li>}
        </ul>
      </div>
    );
  }

  if (activeTab === "enquiries") {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
        <h2 className="font-serif text-2xl text-[#49260F]">Website Contact &amp; Enquiry Inbox</h2>
        <div className="divide-y divide-[#DFD5CA]">
          {data.enquiries.map((e) => (
            <div key={e.id} className="py-4 flex flex-wrap justify-between gap-4 text-sm">
              <div className="space-y-1 max-w-2xl">
                <p className="font-medium text-[#49260F]">
                  {e.name} · <span className="text-xs text-[#75675E]">{e.phone} · {e.email}</span>
                </p>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9974D]">{e.subject ?? e.type}</p>
                <p className="text-xs text-[#75675E] whitespace-pre-line">{e.message}</p>
              </div>
              <select
                value={e.status}
                onChange={(ev) =>
                  postCms({ module: "enquiry", id: e.id, status: ev.target.value }, "Enquiry status updated.")
                }
                className="px-3 py-1.5 border border-[#DFD5CA] text-xs h-fit"
              >
                <option value="NEW">New</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          ))}
          {data.enquiries.length === 0 && <p className="py-4 text-sm text-[#75675E]">No website enquiries received yet.</p>}
        </div>
      </div>
    );
  }

  if (activeTab === "promotions") {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 space-y-6">
        <h2 className="font-serif text-2xl text-[#49260F]">Offers &amp; Promotions</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postCms(
              {
                module: "promotion",
                code: promoCode,
                title: promoTitle,
                description: promoDesc,
                discountType: promoType,
                discountValue: Number(promoValue),
                isActive: true,
              },
              "Promotion saved."
            );
            setPromoCode("");
            setPromoTitle("");
            setPromoDesc("");
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input required placeholder="CODE" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm uppercase" />
          <input required placeholder="Offer Title" value={promoTitle} onChange={(e) => setPromoTitle(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required placeholder="Description" value={promoDesc} onChange={(e) => setPromoDesc(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <div className="flex gap-2">
            <select value={promoType} onChange={(e) => setPromoType(e.target.value as "PERCENT" | "FIXED_CENTS")} className="px-2 py-2 border border-[#DFD5CA] text-xs">
              <option value="PERCENT">%</option>
              <option value="FIXED_CENTS">Cents</option>
            </select>
            <input type="number" min={1} value={promoValue} onChange={(e) => setPromoValue(Number(e.target.value))} className="w-20 px-2 py-2 border border-[#DFD5CA] text-sm" />
          </div>
          <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">
            Save Offer
          </button>
        </form>
        <ul className="divide-y divide-[#DFD5CA] text-sm">
          {data.promotions.map((p) => (
            <li key={p.id} className="py-3 flex justify-between">
              <div>
                <p className="font-medium text-[#49260F]">{p.code} — {p.title}</p>
                <p className="text-xs text-[#75675E]">{p.description}</p>
              </div>
              <span className="text-xs text-[#49260F]">
                {p.discountType === "PERCENT" ? `${p.discountValue}% off` : `$${(p.discountValue / 100).toFixed(2)} off`} · Used {p.usedCount}
              </span>
            </li>
          ))}
          {data.promotions.length === 0 && <li className="py-3 text-xs text-[#75675E]">No promotions configured yet.</li>}
        </ul>
      </div>
    );
  }

  const titleLen = seoTitle.trim().length;
  const descLen = seoDesc.trim().length;

  return (
    <div className="bg-white border border-[#DFD5CA] p-6 space-y-6 text-[#49260F]">
      <div>
        <h2 className="font-serif text-2xl">SEO Metadata Management</h2>
        <p className="text-xs text-[#75675E] mt-1">
          Configure page titles, meta descriptions, and search previews. Character counts are guidance only.
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          postCms({ module: "seo", path: seoPath, title: seoTitle, description: seoDesc, noIndex: false }, "SEO metadata updated.");
        }}
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        <input required placeholder="Route path (e.g. /services)" value={seoPath} onChange={(e) => setSeoPath(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
        <input required placeholder="Page Title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
        <input required placeholder="Meta Description" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
        <button type="submit" className="px-5 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em] w-fit">
          Save SEO Metadata
        </button>
      </form>

      {/* Live Search Result Preview */}
      <div className="p-4 bg-[#F9F6F0] border border-[#DFD5CA] space-y-1.5">
        <p className="text-[10px] uppercase tracking-[0.14em] text-[#75675E]">Search Result Preview</p>
        <p className="text-xs text-[#75675E]">https://trizasbeautysalon.com{seoPath.startsWith("/") ? seoPath : `/${seoPath}`}</p>
        <p className="text-lg font-medium text-[#1A0DAB]">
          {seoTitle || "Triza’s Beauty Salon | Hair, Brows, Skin & Nails in Jersey City, NJ"}
        </p>
        <p className="text-xs text-[#545454] max-w-2xl">
          {seoDesc || "Experience personalized haircuts, eyebrow threading, facials, manicures, and occasion makeup in Journal Square, Jersey City."}
        </p>
        <p className="text-[11px] text-[#75675E] pt-1">
          Title length: {titleLen} chars {titleLen > 60 ? "(consider tightening)" : ""} · Description length: {descLen} chars {descLen > 160 ? "(may truncate)" : ""}
        </p>
      </div>

      <ul className="divide-y divide-[#DFD5CA] text-sm">
        {data.seo.map((s) => (
          <li key={s.id} className="py-3 flex justify-between gap-4">
            <div>
              <p className="font-medium text-[#49260F]">{s.path} — {s.title}</p>
              <p className="text-xs text-[#75675E]">{s.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSeoPath(s.path);
                setSeoTitle(s.title);
                setSeoDesc(s.description);
              }}
              className="text-xs underline h-fit"
            >
              Edit
            </button>
          </li>
        ))}
        {data.seo.length === 0 && <li className="py-3 text-xs text-[#75675E]">Using default SEO metadata from config.</li>}
      </ul>
    </div>
  );
}
