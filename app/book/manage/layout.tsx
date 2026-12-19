import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manage Appointment",
  robots: { index: false, follow: false },
};

export default function ManageAppointmentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
