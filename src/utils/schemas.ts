/**
 * Shared Zod schemas untuk validasi batas input di seluruh MCP tools.
 */

import { z } from "zod";

import { isValidCalendarDate } from "./date.js";

export const athleteIdSchema = z
  .string()
  .trim()
  .regex(/^(0|self|i?\d+)$/, 'athleteId harus berupa "0", "self", angka, atau format i+angka');

export const safeResourceIdSchema = z
  .string()
  .trim()
  .min(1, "ID resource tidak boleh kosong")
  .max(128, "ID resource terlalu panjang (maks 128 karakter)")
  .regex(/^[a-zA-Z0-9_-]+$/, "ID resource hanya boleh berisi huruf, angka, '-' atau '_'");

export const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine(isValidCalendarDate, "Tanggal kalender tidak valid (mis. 2026-02-31)");

export const timeHHMMSchema = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Format waktu harus 24 jam HH:MM (00:00–23:59)");

function exceedsMaxDepth(value: unknown, maxDepth: number, currentDepth = 1): boolean {
  if (value === null || typeof value !== "object") {
    return false;
  }
  if (currentDepth > maxDepth) {
    return true;
  }
  const children = Array.isArray(value) ? value : Object.values(value);
  return children.some((child) => exceedsMaxDepth(child, maxDepth, currentDepth + 1));
}

export function boundedJsonObjectSchema(
  maxBytes = 32_768,
  maxDepth = 6,
): z.ZodType<Record<string, unknown>> {
  return z
    .record(z.string(), z.unknown())
    .refine(
      (obj) => !exceedsMaxDepth(obj, maxDepth),
      `Kedalaman objek JSON melebihi batas maksimum (${maxDepth} tingkat)`,
    )
    .refine((obj) => {
      try {
        return Buffer.byteLength(JSON.stringify(obj), "utf8") <= maxBytes;
      } catch {
        return false;
      }
    }, `Ukuran payload JSON melebihi batas maksimum (${maxBytes} byte)`);
}
