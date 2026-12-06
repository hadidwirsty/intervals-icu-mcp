import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "./config.js";

describe("loadConfig", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.INTERVALS_API_BASE_URL;
    delete process.env.INTERVALS_ATHLETE_ID;
    process.env.INTERVALS_API_KEY = "test_key";
  });

  afterEach(() => {
    for (const key of ["INTERVALS_API_BASE_URL", "INTERVALS_ATHLETE_ID", "INTERVALS_API_KEY"] as const) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    vi.restoreAllMocks();
  });

  it("menggunakan default baseUrl HTTPS saat INTERVALS_API_BASE_URL tidak diset", () => {
    const cfg = loadConfig();
    expect(cfg.baseUrl).toBe("https://intervals.icu/api/v1");
    expect(cfg.athleteId).toBe("");
    expect(cfg.apiKey).toBe("test_key");
  });

  it("menormalkan trailing slash pada INTERVALS_API_BASE_URL yang valid", () => {
    process.env.INTERVALS_API_BASE_URL = "https://intervals.icu/api/v1///";
    const cfg = loadConfig();
    expect(cfg.baseUrl).toBe("https://intervals.icu/api/v1");
  });

  it("menerima subdomain *.intervals.icu dengan HTTPS", () => {
    process.env.INTERVALS_API_BASE_URL = "https://api.intervals.icu/v1/";
    const cfg = loadConfig();
    expect(cfg.baseUrl).toBe("https://api.intervals.icu/v1");
  });

  it("menolak URL non-HTTPS seperti http://intervals.icu/api/v1", () => {
    process.env.INTERVALS_API_BASE_URL = "http://intervals.icu/api/v1";
    expect(() => loadConfig()).toThrow(/HTTPS/i);
  });

  it("menolak host eksternal di luar allowlist intervals.icu", () => {
    process.env.INTERVALS_API_BASE_URL = "https://evil.example/api";
    expect(() => loadConfig()).toThrow(/intervals\.icu/i);

    process.env.INTERVALS_API_BASE_URL = "https://evilintervals.icu/api/v1";
    expect(() => loadConfig()).toThrow(/intervals\.icu/i);
  });

  it("menolak URL yang tidak dapat diparsing atau mengandung query/userinfo", () => {
    process.env.INTERVALS_API_BASE_URL = "not-a-valid-url";
    expect(() => loadConfig()).toThrow();

    process.env.INTERVALS_API_BASE_URL = "https://user:pass@intervals.icu/api/v1";
    expect(() => loadConfig()).toThrow();

    process.env.INTERVALS_API_BASE_URL = "https://intervals.icu/api/v1?x=1";
    expect(() => loadConfig()).toThrow();
  });

  it("menerima format INTERVALS_ATHLETE_ID yang valid (0, self, numeric, i-prefix)", () => {
    for (const validId of ["0", "self", "123456", "i123456"]) {
      process.env.INTERVALS_ATHLETE_ID = validId;
      expect(loadConfig().athleteId).toBe(validId);
    }
  });

  it("menolak INTERVALS_ATHLETE_ID dengan format tidak valid atau path traversal", () => {
    for (const invalidId of ["../admin", "i123/events", "abc", "i", "i123?x=1"]) {
      process.env.INTERVALS_ATHLETE_ID = invalidId;
      expect(() => loadConfig()).toThrow(/INTERVALS_ATHLETE_ID/);
    }
  });
});
