function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export interface IcsAppointmentPayload {
  publicRef: string;
  startAt: Date;
  endAt: Date;
  summary: string;
  description: string;
  location: string;
}

/**
 * Generates an RFC 5545 compliant .ics calendar file locally without external APIs.
 */
export function generateAppointmentIcs(payload: IcsAppointmentPayload): string {
  const now = formatIcsUtc(new Date());
  const start = formatIcsUtc(payload.startAt);
  const end = formatIcsUtc(payload.endAt);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Triza's Beauty Salon//Independent Booking System//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${payload.publicRef}@trizasbeautysalon.com`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(payload.summary)}`,
    `DESCRIPTION:${escapeIcsText(payload.description)}`,
    `LOCATION:${escapeIcsText(payload.location)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
