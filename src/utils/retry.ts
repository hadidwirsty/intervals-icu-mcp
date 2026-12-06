// src/utils/retry.ts
/**
 * Utility untuk kalkulasi retry delay dan parsing header Retry-After.
 * Pure functions — tidak ada side effects selain Math.random() dan Date.now() pada parsing HTTP-date.
 */

const BASE_DELAY_MS = 1000;
const MAX_JITTER_MS = 200;

export const MAX_RETRY_DELAY_MS = 30_000;

/**
 * Mem-parsing header `Retry-After` (detik integer non-negatif atau HTTP-date).
 * Mengembalikan jumlah detik non-negatif, atau `undefined` jika tidak valid / negatif.
 */
export function parseRetryAfterHeader(headerValue: string | null): number | undefined {
  if (headerValue === null) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    if (!/^\d+$/.test(trimmed)) return undefined;
    const parsedSeconds = Number(trimmed);
    return Number.isSafeInteger(parsedSeconds) && parsedSeconds >= 0 ? parsedSeconds : undefined;
  }

  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) return undefined;

  const remainingSeconds = Math.ceil((parsedMs - Date.now()) / 1000);
  return Math.max(0, remainingSeconds);
}

/**
 * Menghitung delay retry dengan exponential backoff, jitter, dan batas maksimum 30 detik.
 *
 * @param attempt - Nomor percobaan (0-indexed). Attempt 0 = delay base.
 * @param retryAfterSeconds - Nilai dari header Retry-After (detik). Jika valid, override backoff.
 * @returns Delay dalam milliseconds, ter-clamp pada MAX_RETRY_DELAY_MS.
 */
export function calculateRetryDelay(attempt: number, retryAfterSeconds?: number): number {
  const safeAttempt = Number.isFinite(attempt) && attempt >= 0 ? attempt : 0;
  const jitter = Math.floor(Math.random() * MAX_JITTER_MS);

  if (
    retryAfterSeconds !== undefined &&
    Number.isFinite(retryAfterSeconds) &&
    retryAfterSeconds >= 0
  ) {
    return Math.min(retryAfterSeconds * 1000 + jitter, MAX_RETRY_DELAY_MS);
  }

  return Math.min(BASE_DELAY_MS * Math.pow(2, safeAttempt) + jitter, MAX_RETRY_DELAY_MS);
}
