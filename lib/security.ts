const rateStore = new Map<string, number[]>();
let lastPruneAt = 0;

function pruneRateStore(now: number, maxWindowMs = 15 * 60_000) {
  if (now - lastPruneAt < 60_000) return;
  lastPruneAt = now;
  for (const [key, timestamps] of rateStore.entries()) {
    const active = timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      rateStore.delete(key);
    } else {
      rateStore.set(key, active);
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function checkRateLimit(
  bucket: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  pruneRateStore(now);
  const key = `${bucket}:${identifier}`;
  const recent = (rateStore.get(key) ?? []).filter((ts) => now - ts < windowMs);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  rateStore.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) before CSV quoting.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
