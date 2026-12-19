import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Studio Manager Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
