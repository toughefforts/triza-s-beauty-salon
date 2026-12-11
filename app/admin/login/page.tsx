"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please verify the database connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-20 bg-[#F9F6F0] min-h-[75vh] flex items-center">
      <div className="editorial-container max-w-md w-full">
        <div className="bg-white border border-[#DFD5CA] p-8 md:p-10 space-y-6">
          <div className="space-y-2 text-center">
            <Lock className="h-7 w-7 text-[#C9974D] mx-auto" />
            <p className="editorial-eyebrow text-[#C9974D]">Staff & Owner Portal</p>
            <h1 className="font-serif text-3xl text-[#49260F]">Triza’s Studio Manager</h1>
            <p className="text-xs text-[#75675E]">
              Sign in with your salon administrator credentials.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-[#FFF8F6] border border-[#9E3F32] text-xs text-[#7A271D]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F]">
              <span>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
              />
            </label>

            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-[#49260F]">
              <span>Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-[#DFD5CA] bg-[#F9F6F0] text-sm normal-case tracking-normal focus:outline-none focus:border-[#49260F]"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#49260F] text-[#F9F6F0] text-xs uppercase tracking-[0.18em] hover:bg-[#3A1E0C] disabled:opacity-50"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <div className="pt-2 text-center">
            <Link href="/" className="text-xs text-[#75675E] underline hover:text-[#49260F]">
              Return to Triza’s Beauty Salon
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
