"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

interface BookingCTAProps {
  label?: string;
  href?: string;
  variant?: "primary" | "secondary" | "outline" | "light";
  categorySlug?: string;
  className?: string;
  onClickExtra?: () => void;
}

export function BookingCTA({
  label = "Book an Appointment",
  href,
  variant = "primary",
  categorySlug,
  className = "",
  onClickExtra,
}: BookingCTAProps) {
  const targetHref =
    href ?? (categorySlug ? `/book?category=${encodeURIComponent(categorySlug)}` : "/book");

  const baseStyles =
    "group inline-flex items-center justify-center gap-2.5 text-sm font-medium tracking-[0.12em] uppercase transition-all duration-300 px-7 py-4 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2";

  const variants: Record<NonNullable<BookingCTAProps["variant"]>, string> = {
    primary:
      "bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] border border-[#49260F]",
    secondary:
      "bg-[#E7D8CB] text-[#49260F] hover:bg-[#DFCBB9] border border-[#E7D8CB]",
    outline:
      "bg-transparent text-[#49260F] border border-[#49260F]/40 hover:border-[#49260F] hover:bg-[#49260F] hover:text-[#F9F6F0]",
    light:
      "bg-[#F9F6F0] text-[#49260F] hover:bg-[#FFFFFF] border border-[#F9F6F0]",
  };

  return (
    <Link
      href={targetHref}
      onClick={() => {
        trackEvent(categorySlug ? "service_booking_click" : "book_appointment_click", {
          category: categorySlug ?? "general",
          label,
        });
        onClickExtra?.();
      }}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      <span>{label}</span>
      <ArrowUpRight
        className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
