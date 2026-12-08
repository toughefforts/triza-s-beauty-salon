"use client";

import Link from "next/link";
import { Phone, MapPin, Calendar } from "lucide-react";
import { BUSINESS_CONFIG } from "@/config/business";
import { trackEvent } from "@/lib/analytics";

export function MobileActionBar() {
  return (
    <div
      aria-label="Quick salon actions"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F9F6F0]/95 backdrop-blur-md border-t border-[#DFD5CA] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 divide-x divide-[#DFD5CA]">
        <a
          href={BUSINESS_CONFIG.contact.primaryPhoneHref}
          onClick={() => trackEvent("phone_click", { location: "mobile_action_bar" })}
          className="flex items-center justify-center gap-1.5 py-3.5 text-xs uppercase tracking-[0.12em] text-[#49260F] font-medium"
        >
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Call</span>
        </a>
        <a
          href={BUSINESS_CONFIG.primaryLocation.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("directions_click", { location: "mobile_action_bar" })}
          className="flex items-center justify-center gap-1.5 py-3.5 text-xs uppercase tracking-[0.12em] text-[#49260F] font-medium"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Directions</span>
        </a>
        <Link
          href="/book"
          onClick={() => trackEvent("book_appointment_click", { location: "mobile_action_bar" })}
          className="flex items-center justify-center gap-1.5 py-3.5 text-xs uppercase tracking-[0.12em] bg-[#49260F] text-[#F9F6F0] font-medium"
        >
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Book Now</span>
        </Link>
      </div>
    </div>
  );
}
