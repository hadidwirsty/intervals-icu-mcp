// src/client.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock config
vi.mock("./config.js", () => ({
  config: { apiKey: "test-key", athleteId: "i123", baseUrl: "https://intervals.icu/api/v1/" },
}));

// Mock retry delay saja sambil mempertahankan parseRetryAfterHeader aktual
vi.mock("./utils/retry.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./utils/retry.js")>();
  return {
    ...actual,
    calculateRetryDelay: vi.fn().mockReturnValue(0),
  };
});

import { intervalsRequest, isApiError, resolveAthleteId } from "./client.js";
import { config } from "./config.js";

describe("intervalsRequest retry & hardening behavior", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("should not retry on 401 Unauthorized", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => "Unauthorized",
      headers: { get: () => null },
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/test");
    expect(isApiError(result)).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("should retry on 429 and succeed on 2nd attempt", async () => {
    let callCount = 0;
    const mockFetch = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        return {
          ok: false,
          status: 429,
          text: async () => "Rate Limited",
          headers: { get: (h: string) => (h === "Retry-After" ? "0" : null) },
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ data: "success" }),
        headers: { get: () => null },
      };
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/test");
    expect(isApiError(result)).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("mengirim redirect: 'error', signal timeout, dan User-Agent terpusat pada fetch", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
      headers: { get: () => null },
    });
    vi.stubGlobal("fetch", mockFetch);

    await intervalsRequest("/athlete/i123/wellness", {
      params: { oldest: "2026-01-01", ext: ["ctl", "atl"] },
    });

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      "https://intervals.icu/api/v1/athlete/i123/wellness?oldest=2026-01-01&ext=ctl&ext=atl",
    );
    expect(init.redirect).toBe("error");
    expect(init.signal).toBeDefined();
    expect((init.headers as Record<string, string>)["User-Agent"]).toMatch(
      /^intervals-icu-mcp\/\d+\.\d+\.\d+$/,
    );
  });

  it("TIDAK me-retry request non-idempotent (POST/PUT/DELETE) ketika terjadi network error", async () => {
    for (const method of ["POST", "PUT", "DELETE"] as const) {
      const mockFetch = vi.fn().mockRejectedValue(new Error("ECONNRESET"));
      vi.stubGlobal("fetch", mockFetch);

      const result = await intervalsRequest("/athlete/i123/events", {
        method,
        body: { name: "Test" },
      });

      expect(isApiError(result)).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    }
  });

  it("mengembalikan ApiError eksplisit saat HTTP 200 berisi HTML / non-JSON", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "<html><body>Bad Gateway Proxy</body></html>",
      headers: { get: () => null },
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/athlete/i123");
    expect(isApiError(result)).toBe(true);
    if (isApiError(result)) {
      expect(result.statusCode).toBe(200);
      expect(result.message).toMatch(/JSON/i);
    }
  });

  it("menyertakan cuplikan pesan ter-sanitasi <= 200 karakter pada error 422", async () => {
    const longHtmlError = `<script>alert(1)</script>${"x".repeat(260)}`;
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      text: async () => longHtmlError,
      headers: { get: () => null },
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/athlete/i123/events", { method: "POST" });
    expect(isApiError(result)).toBe(true);
    if (isApiError(result)) {
      expect(result.statusCode).toBe(422);
      expect(result.message).toContain("422");
      expect(result.message).not.toContain("<script>");
      const detail = result.message.split(" — ")[1] ?? "";
      expect(detail.length).toBeGreaterThan(0);
      expect(detail.length).toBeLessThanOrEqual(200);
    }
  });

  it("mem-parsing header Retry-After berbentuk HTTP-date pada status 429", async () => {
    const { calculateRetryDelay } = await import("./utils/retry.js");
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-05T10:00:00.000Z"));

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        text: async () => "Rate Limited",
        headers: {
          get: (h: string) =>
            h.toLowerCase() === "retry-after" ? "Sat, 05 Dec 2026 10:00:10 GMT" : null,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
        headers: { get: () => null },
      });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/test");
    expect(isApiError(result)).toBe(false);
    expect(calculateRetryDelay).toHaveBeenCalledWith(0, 10);
  });

  it("menolak respons melebihi 10 MB melalui header Content-Length", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "{}",
      headers: { get: (h: string) => (h.toLowerCase() === "content-length" ? String(11 * 1024 * 1024) : null) },
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/test");
    expect(isApiError(result)).toBe(true);
    if (isApiError(result)) {
      expect(result.message).toMatch(/10 MB|batas/i);
    }
  });

  it("mengembalikan error 429 habis retry setelah seluruh percobaan gagal", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => "Too Many Requests",
      headers: { get: () => "0" },
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await intervalsRequest("/test", { maxRetries: 2 });
    expect(isApiError(result)).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    if (isApiError(result)) {
      expect(result.statusCode).toBe(429);
      expect(result.message).toContain("429 Too Many Requests");
    }
  });

  it("gagal secara eksplisit jika config.apiKey kosong atau config.baseUrl tidak valid", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const prevKey = config.apiKey;
    const prevBase = config.baseUrl;
    config.apiKey = "";
    try {
      const noKey = await intervalsRequest("/test");
      expect(isApiError(noKey)).toBe(true);
      if (isApiError(noKey)) {
        expect(noKey.message).toContain("INTERVALS_API_KEY");
      }

      config.apiKey = prevKey;
      config.baseUrl = "not-a-valid-url";
      const badUrl = await intervalsRequest("/test");
      expect(isApiError(badUrl)).toBe(true);
      if (isApiError(badUrl)) {
        expect(badUrl.message).toContain("URL request tidak valid");
      }
      expect(mockFetch).not.toHaveBeenCalled();
    } finally {
      config.apiKey = prevKey;
      config.baseUrl = prevBase;
    }
  });
});

describe("resolveAthleteId", () => {
  it("menormalkan '0' dan 'self' menjadi '0' tanpa menambahkan prefix 'i'", () => {
    expect(resolveAthleteId("0")).toEqual({ id: "0" });
    expect(resolveAthleteId("self")).toEqual({ id: "0" });
  });

  it("menambahkan prefix 'i' pada ID numerik dan mempertahankan prefix 'i' yang sudah ada", () => {
    expect(resolveAthleteId("123456")).toEqual({ id: "i123456" });
    expect(resolveAthleteId("i123456")).toEqual({ id: "i123456" });
  });

  it("menolak karakter traversal maupun ID tidak valid", () => {
    for (const bad of ["../i999", "i123/admin", "i123?x=1", "iself", "abc"]) {
      const res = resolveAthleteId(bad);
      expect(res.error).toBeDefined();
      expect(res.id).toBeUndefined();
    }
  });
});
