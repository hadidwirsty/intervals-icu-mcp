// src/utils/schemas.test.ts
import { describe, expect, it } from "vitest";
import {
  athleteIdSchema,
  boundedJsonObjectSchema,
  calendarDateSchema,
  safeResourceIdSchema,
  timeHHMMSchema,
} from "./schemas.js";

describe("shared Zod schemas", () => {
  it("athleteIdSchema menerima 0, self, angka, i+angka dan menolak traversal", () => {
    for (const ok of ["0", "self", "555755", "i555755"]) {
      expect(athleteIdSchema.safeParse(ok).success).toBe(true);
    }
    for (const bad of ["../i1", "i123/x", "iself", ""]) {
      expect(athleteIdSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("safeResourceIdSchema menerima ID alfanumerik/_/- dan menolak path traversal", () => {
    expect(safeResourceIdSchema.safeParse("act-123_abc").success).toBe(true);
    expect(safeResourceIdSchema.safeParse("../123").success).toBe(false);
    expect(safeResourceIdSchema.safeParse("123/foo").success).toBe(false);
    expect(safeResourceIdSchema.safeParse("").success).toBe(false);
  });

  it("calendarDateSchema menolak tanggal kalender mustahil seperti 2026-02-31", () => {
    expect(calendarDateSchema.safeParse("2026-02-28").success).toBe(true);
    expect(calendarDateSchema.safeParse("2024-02-29").success).toBe(true);
    expect(calendarDateSchema.safeParse("2026-02-31").success).toBe(false);
    expect(calendarDateSchema.safeParse("2026-02-29").success).toBe(false);
    expect(calendarDateSchema.safeParse("2026-9-1").success).toBe(false);
  });

  it("timeHHMMSchema memvalidasi format 24 jam HH:MM", () => {
    expect(timeHHMMSchema.safeParse("05:30").success).toBe(true);
    expect(timeHHMMSchema.safeParse("23:59").success).toBe(true);
    expect(timeHHMMSchema.safeParse("24:00").success).toBe(false);
    expect(timeHHMMSchema.safeParse("05:60").success).toBe(false);
    expect(timeHHMMSchema.safeParse("5:30").success).toBe(false);
  });

  it("boundedJsonObjectSchema menolak objek melebihi batas byte atau kedalaman nesting", () => {
    const schema = boundedJsonObjectSchema(100, 3);
    expect(schema.safeParse({ a: { b: 1 } }).success).toBe(true);
    expect(schema.safeParse({ data: "x".repeat(120) }).success).toBe(false);
    expect(schema.safeParse({ a: { b: { c: { d: 1 } } } }).success).toBe(false);
  });
});
