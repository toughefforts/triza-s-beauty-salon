export const SALON_TIME_ZONE = "America/New_York";

const dateCaFormatters = new Map<string, Intl.DateTimeFormat>();
const timeUsFormatters = new Map<string, Intl.DateTimeFormat>();
const dateUsFormatters = new Map<string, Intl.DateTimeFormat>();
const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const dayBaseUtcCache = new Map<string, number | null>();

function getDateCaFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = dateCaFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateCaFormatters.set(timeZone, fmt);
  }
  return fmt;
}

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = partsFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    partsFormatters.set(timeZone, fmt);
  }
  return fmt;
}

/**
 * Returns YYYY-MM-DD in the given IANA timezone for a UTC Date.
 */
export function formatDateInZone(date: Date, timeZone = SALON_TIME_ZONE): string {
  const parts = getDateCaFormatter(timeZone).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Returns day-of-week (0 = Sunday .. 6 = Saturday) for YYYY-MM-DD in salon local time.
 */
export function getDayOfWeekInZone(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

/**
 * Parses "HH:mm" into minutes since local midnight.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(":").map(Number);
  return hh * 60 + mm;
}

/**
 * Formats minutes since midnight into 12-hour AM/PM American English format.
 */
export function formatMinutes12Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Formats a UTC Date into Jersey City local time (12-hour AM/PM).
 */
export function formatTimeInZone(date: Date, timeZone = SALON_TIME_ZONE): string {
  let fmt = timeUsFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    timeUsFormatters.set(timeZone, fmt);
  }
  return fmt.format(date);
}

/**
 * Formats a UTC Date into American English MM/DD/YYYY in salon local time.
 */
export function formatUsDateInZone(date: Date, timeZone = SALON_TIME_ZONE): string {
  let fmt = dateUsFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
    dateUsFormatters.set(timeZone, fmt);
  }
  return fmt.format(date);
}

function exactZonedMinutesToUtcMs(
  y: number,
  m: number,
  d: number,
  minutesSinceMidnight: number,
  timeZone: string
): number {
  const hh = Math.floor(minutesSinceMidnight / 60);
  const mm = minutesSinceMidnight % 60;
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  const formatter = getPartsFormatter(timeZone);

  const getZoneParts = (ms: number) => {
    const parts = formatter.formatToParts(new Date(ms));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const hourVal = get("hour") === 24 ? 0 : get("hour");
    return Date.UTC(get("year"), get("month") - 1, get("day"), hourVal, get("minute"), get("second"));
  };

  const renderedAtGuess = getZoneParts(utcGuess);
  const offsetMs = renderedAtGuess - utcGuess;
  const corrected = utcGuess - offsetMs;
  const renderedAtCorrected = getZoneParts(corrected);
  const secondDiff = renderedAtCorrected - utcGuess;
  return corrected - secondDiff;
}

/**
 * Converts a salon-local date ("YYYY-MM-DD") and minutes since midnight into an exact UTC Date,
 * properly accounting for EST/EDT Daylight Saving Time transitions in America/New_York.
 */
export function zonedMinutesToUtcDate(
  dateStr: string,
  minutesSinceMidnight: number,
  timeZone = SALON_TIME_ZONE
): Date {
  const cacheKey = `${timeZone}|${dateStr}`;
  let cachedBase = dayBaseUtcCache.get(cacheKey);

  const [y, m, d] = dateStr.split("-").map(Number);

  if (cachedBase === undefined) {
    const startMs = exactZonedMinutesToUtcMs(y, m, d, 0, timeZone);
    const endMs = exactZonedMinutesToUtcMs(y, m, d, 1380, timeZone);
    // If offset at 00:00 and 23:00 match (all non-DST transition days), linear offset is exact
    cachedBase = endMs - startMs === 1380 * 60_000 ? startMs : null;
    if (dayBaseUtcCache.size > 500) dayBaseUtcCache.clear();
    dayBaseUtcCache.set(cacheKey, cachedBase);
  }

  if (cachedBase !== null && minutesSinceMidnight >= 0 && minutesSinceMidnight < 1440) {
    return new Date(cachedBase + minutesSinceMidnight * 60_000);
  }

  return new Date(exactZonedMinutesToUtcMs(y, m, d, minutesSinceMidnight, timeZone));
}

/**
 * Adds `days` calendar days to "YYYY-MM-DD".
 */
export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}
