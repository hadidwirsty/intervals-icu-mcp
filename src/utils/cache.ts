// src/utils/cache.ts
/**
 * In-memory TTL + LRU cache berbasis native Map.
 * Zero external dependency. Tidak cocok untuk data sensitif (API key, credentials).
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_MAX_ENTRIES = 500;
const DEFAULT_MAX_ENTRY_BYTES = 2 * 1024 * 1024;

export class InMemoryCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly maxEntryBytes: number;

  constructor(
    maxEntries = DEFAULT_MAX_ENTRIES,
    maxEntryBytes = DEFAULT_MAX_ENTRY_BYTES,
  ) {
    if (!Number.isInteger(maxEntries) || maxEntries <= 0) {
      throw new RangeError("maxEntries harus berupa bilangan bulat positif.");
    }
    if (!Number.isFinite(maxEntryBytes) || maxEntryBytes <= 0) {
      throw new RangeError("maxEntryBytes harus bernilai positif.");
    }
    this.maxEntries = maxEntries;
    this.maxEntryBytes = maxEntryBytes;
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh urutan LRU dengan memindahkan entry ke akhir Map (MRU).
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      this.store.delete(key);
      return;
    }

    if (!this.isWithinByteLimit(value)) {
      return;
    }

    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      this.evictExpiredEntries();
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey !== undefined) this.store.delete(oldestKey);
      }
    }

    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  private evictExpiredEntries(): void {
    const now = Date.now();
    for (const [entryKey, entry] of this.store) {
      if (now > entry.expiresAt) {
        this.store.delete(entryKey);
      }
    }
  }

  private isWithinByteLimit(value: T): boolean {
    try {
      const serialized = JSON.stringify(value);
      const byteLength = serialized === undefined ? 0 : Buffer.byteLength(serialized, "utf8");
      return byteLength <= this.maxEntryBytes;
    } catch {
      return false;
    }
  }
}
