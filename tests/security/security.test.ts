import { describe, expect, it } from "vitest";
import { checkRateLimit, sanitizeCsvCell } from "@/lib/security";

describe("Security utilities", () => {
  it("neutralizes spreadsheet formula injection in CSV export cells", () => {
    expect(sanitizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(sanitizeCsvCell("+15512090073")).toBe("'+15512090073");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvCell('Jane "Doe", VIP')).toBe('"Jane ""Doe"", VIP"');
    expect(sanitizeCsvCell("Normal Name")).toBe("Normal Name");
  });

  it("enforces sliding-window rate limits per bucket and identifier", () => {
    const bucket = `test-${Date.now()}`;
    expect(checkRateLimit(bucket, "1.2.3.4", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(bucket, "1.2.3.4", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(bucket, "1.2.3.4", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different IP remains unaffected
    expect(checkRateLimit(bucket, "5.6.7.8", 2, 60_000).allowed).toBe(true);
  });
});
