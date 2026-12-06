// src/utils/cache.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryCache } from "./cache.js";

describe("InMemoryCache", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("returns cached value before TTL", () => {
    const cache = new InMemoryCache<string>();
    cache.set("key1", "value1", 5000);
    expect(cache.get("key1")).toBe("value1");
  });

  it("returns undefined after TTL expires", () => {
    const cache = new InMemoryCache<string>();
    cache.set("key1", "value1", 1000);
    vi.advanceTimersByTime(1001);
    expect(cache.get("key1")).toBeUndefined();
  });

  it("has() returns false for expired entry", () => {
    const cache = new InMemoryCache<string>();
    cache.set("key1", "value1", 500);
    vi.advanceTimersByTime(501);
    expect(cache.has("key1")).toBe(false);
  });

  it("evicts oldest entry when max capacity reached", () => {
    const cache = new InMemoryCache<number>(3);
    cache.set("a", 1, 60_000);
    cache.set("b", 2, 60_000);
    cache.set("c", 3, 60_000);
    cache.set("d", 4, 60_000);
    expect(cache.get("a")).toBeUndefined();
    expect(cache.get("d")).toBe(4);
  });

  it("menolak maxEntries <= 0 atau non-integer pada konstruktor", () => {
    expect(() => new InMemoryCache<string>(0)).toThrow(RangeError);
    expect(() => new InMemoryCache<string>(-2)).toThrow(RangeError);
    expect(() => new InMemoryCache<string>(1.5)).toThrow(RangeError);
  });

  it("menerapkan true LRU: akses get() menyelamatkan entry dari eviksi", () => {
    const cache = new InMemoryCache<number>(3);
    cache.set("a", 1, 60_000);
    cache.set("b", 2, 60_000);
    cache.set("c", 3, 60_000);

    // Refresh "a" ke posisi MRU; sekarang "b" menjadi yang paling jarang dipakai
    expect(cache.get("a")).toBe(1);

    cache.set("d", 4, 60_000);
    expect(cache.get("a")).toBe(1);
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("c")).toBe(3);
    expect(cache.get("d")).toBe(4);
  });

  it("update key eksisting saat cache penuh tidak meng-evict key lain", () => {
    const cache = new InMemoryCache<number>(3);
    cache.set("a", 1, 60_000);
    cache.set("b", 2, 60_000);
    cache.set("c", 3, 60_000);

    cache.set("a", 10, 60_000);
    expect(cache.get("a")).toBe(10);
    expect(cache.get("b")).toBe(2);
    expect(cache.get("c")).toBe(3);
  });

  it("membersihkan entri expired sebelum melakukan eviksi LRU atas entri aktif", () => {
    const cache = new InMemoryCache<number>(2);
    cache.set("expired", 1, 1_000);
    cache.set("active", 2, 60_000);

    vi.advanceTimersByTime(1_500);
    cache.set("new", 3, 60_000);

    expect(cache.get("expired")).toBeUndefined();
    expect(cache.get("active")).toBe(2);
    expect(cache.get("new")).toBe(3);
  });

  it("tidak menyimpan payload yang melebihi maxEntryBytes", () => {
    const cache = new InMemoryCache<string>(5, 50);
    cache.set("small", "ok", 60_000);
    cache.set("huge", "x".repeat(100), 60_000);

    expect(cache.get("small")).toBe("ok");
    expect(cache.get("huge")).toBeUndefined();
  });
});
