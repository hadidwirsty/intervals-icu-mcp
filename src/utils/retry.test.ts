// src/utils/retry.test.ts
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateRetryDelay,
  MAX_RETRY_DELAY_MS,
  parseRetryAfterHeader,
} from "./retry.js";

const JITTER_MAX = 200;
const BASE_DELAY = 1000;

describe("calculateRetryDelay", () => {
  it("attempt 0 → delay near 1000ms", () => {
    const delay = calculateRetryDelay(0);
    expect(delay).toBeGreaterThanOrEqual(BASE_DELAY);
    expect(delay).toBeLessThanOrEqual(BASE_DELAY + JITTER_MAX);
  });

  it("attempt 1 → delay near 2000ms", () => {
    const delay = calculateRetryDelay(1);
    expect(delay).toBeGreaterThanOrEqual(BASE_DELAY * 2);
    expect(delay).toBeLessThanOrEqual(BASE_DELAY * 2 + JITTER_MAX);
  });

  it("attempt 2 → delay near 4000ms", () => {
    const delay = calculateRetryDelay(2);
    expect(delay).toBeGreaterThanOrEqual(BASE_DELAY * 4);
    expect(delay).toBeLessThanOrEqual(BASE_DELAY * 4 + JITTER_MAX);
  });

  it("retryAfterSeconds overrides base delay", () => {
    const delay = calculateRetryDelay(0, 5);
    expect(delay).toBeGreaterThanOrEqual(5000);
    expect(delay).toBeLessThanOrEqual(5000 + JITTER_MAX);
  });

  it("membatasi retryAfterSeconds besar (mis. 86400 detik) hingga MAX_RETRY_DELAY_MS", () => {
    const delay = calculateRetryDelay(0, 86_400);
    expect(delay).toBe(MAX_RETRY_DELAY_MS);
    expect(MAX_RETRY_DELAY_MS).toBe(30_000);
  });

  it("mengabaikan retryAfterSeconds NaN atau negatif dan kembali ke backoff normal", () => {
    for (const invalid of [Number.NaN, -5, Number.POSITIVE_INFINITY]) {
      const delay = calculateRetryDelay(0, invalid);
      expect(delay).toBeGreaterThanOrEqual(BASE_DELAY);
      expect(delay).toBeLessThanOrEqual(BASE_DELAY + JITTER_MAX);
    }
  });
});

describe("parseRetryAfterHeader", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("mem-parsing angka detik non-negatif yang valid", () => {
    expect(parseRetryAfterHeader("12")).toBe(12);
    expect(parseRetryAfterHeader(" 0 ")).toBe(0);
  });

  it("mengembalikan undefined untuk nilai tidak valid atau negatif", () => {
    expect(parseRetryAfterHeader(null)).toBeUndefined();
    expect(parseRetryAfterHeader("")).toBeUndefined();
    expect(parseRetryAfterHeader("-10")).toBeUndefined();
    expect(parseRetryAfterHeader("NaN")).toBeUndefined();
    expect(parseRetryAfterHeader("not-a-date")).toBeUndefined();
  });

  it("mem-parsing header HTTP-date menjadi sisa detik positif", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T10:00:00.000Z"));
    expect(parseRetryAfterHeader("Sat, 05 Dec 2026 10:00:15 GMT")).toBe(15);
  });
});
