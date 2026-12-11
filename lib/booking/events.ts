import { EventEmitter } from "events";

export interface AvailabilityChangeEvent {
  reason: string;
  dateStr?: string;
  timestamp: string;
}

const AVAILABILITY_CACHE_TTL_MS = 15_000;

const globalForEvents = globalThis as unknown as {
  bookingEventBus?: EventEmitter;
  availabilityCache?: Map<string, { data: unknown; expiresAt: number }>;
};

export const bookingEventBus: EventEmitter =
  globalForEvents.bookingEventBus ?? new EventEmitter();

bookingEventBus.setMaxListeners(100);

const availabilityCache =
  globalForEvents.availabilityCache ??
  new Map<string, { data: unknown; expiresAt: number }>();

if (process.env.NODE_ENV !== "production") {
  globalForEvents.bookingEventBus = bookingEventBus;
  globalForEvents.availabilityCache = availabilityCache;
}

export function getCachedAvailability<T>(key: string): T | null {
  const entry = availabilityCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    availabilityCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setCachedAvailability(key: string, data: unknown) {
  if (availabilityCache.size > 300) {
    availabilityCache.clear();
  }
  availabilityCache.set(key, {
    data,
    expiresAt: Date.now() + AVAILABILITY_CACHE_TTL_MS,
  });
}

export function invalidateAvailabilityCache() {
  availabilityCache.clear();
}

export function emitAvailabilityChanged(reason: string, dateStr?: string) {
  invalidateAvailabilityCache();
  const payload: AvailabilityChangeEvent = {
    reason,
    dateStr,
    timestamp: new Date().toISOString(),
  };
  bookingEventBus.emit("availability-changed", payload);
}
