"use client";

import { useState } from "react";
import { ShieldCheck, Database, Download } from "lucide-react";

export interface UsersSecurityPayload {
  dbHealth: { ok: boolean; error?: string };
  users: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    totpEnabled: boolean;
    lastLoginAt: string | null;
  }[];
  auditLogs: {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    user: { name: string; email: string; role: string } | null;
  }[];
  backups: {
    id: string;
    filename: string;
    status: string;
    sizeBytes: number;
    note: string | null;
    createdAt: string;
  }[];
}

interface Props {
  activeTab: "users" | "security";
  data: UsersSecurityPayload | null;
  onRefresh: () => void;
  onNotice: (msg: string) => void;
}

export function SystemSecurityPanel({ activeTab, data, onRefresh, onNotice }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("RECEPTIONIST");

  async function callUsersApi(payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      onNotice(json.error ?? "Operation failed.");
      return;
    }
    onNotice(successMsg);
    onRefresh();
  }

  if (!data) {
    return (
      <div className="bg-white border border-[#DFD5CA] p-8 text-sm text-[#75675E]">
        Loading security and user records (Owner permissions required)...
      </div>
    );
  }

  if (activeTab === "users") {
    return (
      <div className="bg-white border border-[#DFD5CA] p-6 space-y-6">
        <h2 className="font-serif text-2xl text-[#49260F]">User Management &amp; Role-Based Access</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            callUsersApi(
              { action: "create_user", name, email, password, role },
              "Administrator account created."
            );
            setName("");
            setEmail("");
            setPassword("");
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <input required type="password" minLength={10} placeholder="Password (min 10 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 border border-[#DFD5CA] text-sm">
            <option value="OWNER">Owner</option>
            <option value="ADMINISTRATOR">Administrator</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="SPECIALIST">Specialist</option>
            <option value="CONTENT_MANAGER">Content Manager</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]">
            Create User
          </button>
        </form>

        <div className="divide-y divide-[#DFD5CA] text-sm">
          {data.users.map((u) => (
            <div key={u.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-[#49260F]">{u.name} · {u.role}</p>
                <p className="text-xs text-[#75675E]">{u.email} · {u.isActive ? "Active" : "Deactivated"}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    callUsersApi({ action: "revoke_sessions", userId: u.id }, `Revoked sessions for ${u.name}.`)
                  }
                  className="px-3 py-1.5 border border-[#DFD5CA] text-xs"
                >
                  Revoke Sessions
                </button>
                <button
                  type="button"
                  onClick={() =>
                    callUsersApi(
                      { action: "update_user", userId: u.id, isActive: !u.isActive },
                      `Account ${!u.isActive ? "activated" : "deactivated"}.`
                    )
                  }
                  className="px-3 py-1.5 border border-[#49260F] text-xs"
                >
                  {u.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#49260F] flex items-center gap-2">
              <Database className="h-5 w-5 text-[#C9974D]" /> Database &amp; Backups
            </h2>
            <span className={`text-xs px-2.5 py-1 ${data.dbHealth.ok ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"}`}>
              {data.dbHealth.ok ? "PostgreSQL Healthy" : "DB Offline"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => callUsersApi({ action: "create_backup" }, "Database backup created in private backups/ folder.")}
            className="px-5 py-2.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.14em]"
          >
            Create Manual Backup Snapshot
          </button>
          <ul className="divide-y divide-[#DFD5CA] text-xs">
            {data.backups.map((b) => (
              <li key={b.id} className="py-2 flex justify-between">
                <span className="font-medium text-[#49260F]">{b.filename}</span>
                <span className="text-[#75675E]">{Math.round(b.sizeBytes / 1024)} KB · {b.status}</span>
              </li>
            ))}
            {data.backups.length === 0 && <li className="py-2 text-[#75675E]">No backup snapshots recorded yet.</li>}
          </ul>
        </div>

        <div className="bg-white border border-[#DFD5CA] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#49260F] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#C9974D]" /> Audit Logs
            </h2>
            <a href="/api/admin/export?type=audit" className="inline-flex items-center gap-1 text-xs underline text-[#49260F]">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
          </div>
          <ul className="divide-y divide-[#DFD5CA] text-xs max-h-80 overflow-y-auto">
            {data.auditLogs.map((l) => (
              <li key={l.id} className="py-2">
                <p className="font-medium text-[#49260F]">{l.action} ({l.entityType})</p>
                <p className="text-[#75675E]">
                  {l.user?.name ?? "System"} · {new Date(l.createdAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
