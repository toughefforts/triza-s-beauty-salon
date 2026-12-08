export type AnalyticsEventName =
  | "book_appointment_click"
  | "booking_started"
  | "phone_click"
  | "directions_click"
  | "service_view"
  | "service_booking_click"
  | "contact_form_submit"
  | "location_view"
  | "gallery_interaction";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Dispatches privacy-safe conversion events (no PII) to GA4 / GTM dataLayer.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  params: Record<string, string | number | boolean> = {}
) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      ...params,
    });
  }
}
