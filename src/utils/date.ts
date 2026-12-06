/**
 * Utility functions untuk kalkulasi tanggal dan validasi kalender.
 * Pure functions — tidak ada side effects, aman untuk unit test.
 */

const CALENDAR_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Memvalidasi string tanggal YYYY-MM-DD termasuk eksistensi hari pada kalender UTC. */
export function isValidCalendarDate(dateStr: string): boolean {
  if (!CALENDAR_DATE_REGEX.test(dateStr)) return false;

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parseValidatedUtcDate(dateStr: string): Date {
  if (!isValidCalendarDate(dateStr)) {
    throw new Error(`Tanggal tidak valid: "${dateStr}". Gunakan format kalender YYYY-MM-DD yang sah.`);
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Menghitung default date range: dari N hari lalu hingga hari ini.
 * @param daysBack - Jumlah hari ke belakang dari hari ini.
 * @returns Object berisi `oldest` dan `newest` dalam format YYYY-MM-DD.
 */
export function getDefaultDateRange(daysBack: number): { oldest: string; newest: string } {
  const newest = new Date().toISOString().slice(0, 10);
  const oldest = new Date(Date.now() - daysBack * 86_400_000).toISOString().slice(0, 10);
  return { oldest, newest };
}

/**
 * Menambahkan sejumlah hari ke string tanggal YYYY-MM-DD.
 */
export function addDays(dateStr: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new Error(`Jumlah hari harus bilangan bulat (diterima: ${days}).`);
  }
  const date = parseValidatedUtcDate(dateStr);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Mengembalikan tanggal hari Senin dari tanggal input atau hari ini.
 */
export function getMondayOfDate(dateStr?: string): string {
  let date: Date;
  if (dateStr !== undefined) {
    date = parseValidatedUtcDate(dateStr);
  } else {
    const now = new Date();
    date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }

  const day = date.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diffToMonday);
  return date.toISOString().slice(0, 10);
}
