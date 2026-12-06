/**
 * Tools untuk events/calendar (planned workouts, notes, races) di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, resolveAthleteId } from "../client.js";
import { errorResult, jsonResult, toToolResult } from "../types.js";
import { addDays } from "../utils/date.js";
import { validateWorkoutDsl } from "../utils/dsl.js";
import { generateWeeklyPlan } from "../utils/plan.js";
import {
  athleteIdSchema,
  boundedJsonObjectSchema,
  calendarDateSchema,
  safeResourceIdSchema,
  timeHHMMSchema,
} from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const EVENT_CATEGORIES = ["WORKOUT", "RACE_A", "RACE_B", "RACE_C", "NOTE"] as const;

export function registerEventTools(server: McpServer): void {
  server.registerTool(
    "get_events",
    {
      title: "Get Events",
      description: "Ambil daftar event kalender (planned workout, race, note) dalam rentang tanggal.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        startDate: calendarDateSchema.optional().describe("Tanggal mulai YYYY-MM-DD. Default hari ini."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir YYYY-MM-DD. Default 30 hari ke depan."),
      },
    },
    async ({ athleteId, startDate, endDate }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const todayStr = new Date().toISOString().slice(0, 10);
      const oldest = startDate ?? todayStr;
      const newest = endDate ?? addDays(todayStr, 30);

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/events`, {
        params: { oldest, newest },
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_event_by_id",
    {
      title: "Get Event By ID",
      description: "Ambil detail satu event kalender berdasarkan event ID.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        eventId: safeResourceIdSchema.describe("Event ID Intervals.icu."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ eventId, athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/events/${encodeURIComponent(eventId)}`,
      );
      return toToolResult(result);
    },
  );

  server.registerTool(
    "delete_event",
    {
      title: "Delete Event",
      description: "Hapus satu event kalender berdasarkan event ID.",
      annotations: { destructiveHint: true },
      inputSchema: {
        eventId: safeResourceIdSchema.describe("Event ID Intervals.icu."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ eventId, athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/events/${encodeURIComponent(eventId)}`,
        { method: "DELETE" },
      );
      return toToolResult(result);
    },
  );

  server.registerTool(
    "add_or_update_planned_workout",
    {
      title: "Add or Update Planned Workout",
      description:
        "Buat atau update planned workout (event kalender kategori WORKOUT, RACE_A, dll) di Intervals.icu. Kirim eventId untuk update, kosongkan untuk membuat baru.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        name: z.string().trim().min(1).max(200).describe("Nama workout."),
        workoutType: z.string().trim().min(1).max(200).describe("Tipe workout, contoh: Ride, Run, Swim, Walk, Row."),
        category: z
          .enum(EVENT_CATEGORIES)
          .optional()
          .describe("Kategori event (WORKOUT, RACE_A, RACE_B, RACE_C, NOTE). Default 'WORKOUT'."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        eventId: safeResourceIdSchema
          .optional()
          .describe("Event ID untuk update. Kosongkan untuk membuat event baru."),
        startDate: calendarDateSchema.optional().describe("Tanggal workout, format YYYY-MM-DD. Default hari ini."),
        startTime: timeHHMMSchema
          .optional()
          .describe("Waktu pelaksanaan, format HH:MM (contoh: '04:45'). Default '00:00'."),
        movingTime: z.number().int().positive().max(86_400).optional().describe("Perkiraan moving time dalam detik."),
        distance: z.number().positive().max(500_000).optional().describe("Perkiraan jarak dalam meter."),
        workoutDoc: boundedJsonObjectSchema()
          .optional()
          .describe(
            "Struktur workout Intervals.icu (dibatasi ukuran & kedalaman objek).",
          ),
        description: z
          .string()
          .max(10_000)
          .optional()
          .describe("Teks deskripsi atau Teks DSL workout Intervals.icu."),
      },
    },
    async ({
      name,
      workoutType,
      category,
      athleteId,
      eventId,
      startDate,
      startTime,
      movingTime,
      distance,
      workoutDoc,
      description,
    }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const date = startDate ?? new Date().toISOString().slice(0, 10);
      const timeStr = startTime ?? "00:00";
      const body: Record<string, unknown> = {
        category: category ?? "WORKOUT",
        name,
        type: workoutType,
        start_date_local: `${date}T${timeStr}:00`,
      };
      if (movingTime !== undefined) body.moving_time = movingTime;
      if (distance !== undefined) body.distance = distance;
      if (workoutDoc !== undefined) body.workout_doc = workoutDoc;
      if (description !== undefined) body.description = description;

      const encodedAthleteId = encodeURIComponent(id);
      const path = eventId
        ? `/athlete/${encodedAthleteId}/events/${encodeURIComponent(eventId)}`
        : `/athlete/${encodedAthleteId}/events`;
      const result = await intervalsRequest(path, {
        method: eventId ? "PUT" : "POST",
        body,
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "add_or_update_note",
    {
      title: "Add or Update Note",
      description: "Buat atau update catatan teks biasa (kategori NOTE) di kalender Intervals.icu.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        name: z.string().trim().min(1).max(200).describe("Judul catatan."),
        description: z.string().max(10_000).describe("Isi catatan (plain text)."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        eventId: safeResourceIdSchema
          .optional()
          .describe("Event ID untuk update. Kosongkan untuk membuat catatan baru."),
        startDate: calendarDateSchema.optional().describe("Tanggal catatan, format YYYY-MM-DD. Default hari ini."),
        color: z
          .string()
          .trim()
          .max(32)
          .optional()
          .describe("Warna catatan, contoh: green, orange, red, blue. Default green."),
      },
    },
    async ({ name, description, athleteId, eventId, startDate, color }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const date = startDate ?? new Date().toISOString().slice(0, 10);
      const body = {
        category: "NOTE",
        name,
        description,
        start_date_local: `${date}T00:00:00`,
        color: color ?? "green",
      };

      const encodedAthleteId = encodeURIComponent(id);
      const path = eventId
        ? `/athlete/${encodedAthleteId}/events/${encodeURIComponent(eventId)}`
        : `/athlete/${encodedAthleteId}/events`;
      const result = await intervalsRequest(path, {
        method: eventId ? "PUT" : "POST",
        body,
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_workout_library",
    {
      title: "Get Workout Library",
      description:
        "Ambil daftar planned workout (template latihan) dari kalender Intervals.icu. Gunakan untuk melihat workout yang tersedia sebelum menjadwalkannya.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        startDate: calendarDateSchema
          .optional()
          .describe("Tanggal mulai pencarian, format YYYY-MM-DD. Default 365 hari lalu."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir pencarian, format YYYY-MM-DD. Default 365 hari ke depan."),
        sport: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe("Filter berdasarkan sport, contoh: 'Run', 'Ride', 'Swim'."),
        resolve: z
          .boolean()
          .optional()
          .describe(
            "Jika true, hitung target spesifik (Watt/BPM/Pace) berdasarkan setting atlet saat ini. Default false.",
          ),
      },
    },
    async ({ athleteId, startDate, endDate, sport, resolve }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const todayStr = new Date().toISOString().slice(0, 10);
      const oldest = startDate ?? addDays(todayStr, -365);
      const newest = endDate ?? addDays(todayStr, 365);

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/events`, {
        params: {
          oldest,
          newest,
          category: "WORKOUT",
          ...(sport ? { type: sport } : {}),
          ...(resolve ? { resolve: true } : {}),
        },
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_workout_by_id",
    {
      title: "Get Workout by ID",
      description:
        "Ambil detail satu planned workout berdasarkan event ID. Mendukung resolve=true untuk mendapatkan target spesifik (Watt/BPM/Pace) sesuai profil atlet.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        eventId: safeResourceIdSchema.describe("ID event/workout di kalender Intervals.icu."),
        resolve: z
          .boolean()
          .optional()
          .describe("Jika true, hitung target spesifik berdasarkan setting atlet. Default false."),
      },
    },
    async ({ athleteId, eventId, resolve }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/events/${encodeURIComponent(eventId)}`,
        { params: resolve ? { resolve: true } : undefined },
      );
      return toToolResult(result);
    },
  );

  server.registerTool(
    "create_running_workout",
    {
      title: "Create Structured Running Workout",
      description:
        "Jadwalkan planned workout berstruktur di kalender Intervals.icu atlet menggunakan format Teks DSL Intervals.icu (contoh: '- 12m 70-80% power, 70-80% pace'). System akan otomatis menghitung durasi, jarak, dan load.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        name: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .describe("Judul workout, contoh: 'Mixed Intervals' atau 'Threshold Tempo Run'."),
        description: z
          .string()
          .min(1)
          .max(10_000)
          .describe(
            "Teks DSL Workout Intervals.icu. Setiap baris langkah diawali '- ' diikuti durasi dan target power/pace/HR.",
          ),
        startDate: calendarDateSchema
          .describe("Tanggal pelaksanaan, format YYYY-MM-DD. Contoh: '2026-08-04'."),
        startTime: timeHHMMSchema
          .optional()
          .describe("Waktu pelaksanaan, format HH:MM. Default '06:00'. Contoh: '05:00'."),
        workoutType: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe("Tipe olahraga, contoh: 'Run', 'Ride', 'Swim'. Default 'Run'."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ name, description, startDate, startTime, workoutType, athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      try {
        const validatedDsl = validateWorkoutDsl(description);
        const timeStr = startTime ?? "06:00";
        const start_date_local = `${startDate}T${timeStr}:00`;

        const body = {
          category: "WORKOUT",
          name,
          type: workoutType ?? "Run",
          description: validatedDsl,
          start_date_local,
        };

        const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/events`, {
          method: "POST",
          body,
        });
        return toToolResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "generate_weekly_plan",
    {
      title: "Generate Norwegian Singles Weekly Plan",
      description:
        "Hasilkan rencana latihan 1 pekan penuh (Senin s.d. Minggu) berbasis Norwegian Singles Training Method. Menghasilkan susunan 7 sesi berstruktur lengkap dengan tanggal, jam, durasi, dan Teks DSL resmi Intervals.icu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        startDateMonday: calendarDateSchema
          .describe("Tanggal hari Senin untuk minggu yang direncanakan, format YYYY-MM-DD. Contoh: '2026-09-21'."),
        targetHours: z
          .number()
          .min(3.0)
          .max(12.0)
          .optional()
          .default(6.0)
          .describe("Target durasi latihan dalam jam (default: 6.0, koridor 5.0–9.0 jam)."),
        qualitySessionsCount: z
          .union([z.literal(2), z.literal(3)])
          .optional()
          .default(3)
          .describe("Jumlah sesi kualitas Sub-T per minggu: 3 (standar) atau 2 (pemula/deload §2.3)."),
        q1Preset: z
          .enum(["short_3m", "micro_1m", "dist_1000m"])
          .optional()
          .describe("Variasi menu Sub-T untuk Quality 1 (Selasa). Default 'short_3m' (10x3m)."),
        q2Preset: z
          .enum(["medium_6m", "long_10m", "dist_2000m", "dist_3000m"])
          .optional()
          .describe("Variasi menu Sub-T untuk Quality 2 (Jumat). Default 'medium_6m' (5x6m)."),
        fastingDays: z
          .array(z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]))
          .max(7)
          .optional()
          .describe("Daftar hari puasa sunnah untuk penyesuaian jam lari sore 16:45 (default: ['Monday', 'Thursday'])."),
        defaultMorningTime: timeHHMMSchema
          .optional()
          .describe("Jam pelaksanaan lari pagi (format HH:MM, default '05:30')."),
        fastingAfternoonTime: timeHHMMSchema
          .optional()
          .describe("Jam pelaksanaan lari ngabuburit sore (format HH:MM, default '16:45')."),
        longRunMinutes: z
          .number()
          .min(60)
          .max(180)
          .optional()
          .describe("Durasi Long Run hari Minggu dalam menit (default: 75m, atau 90m jika targetHours >= 7.0)."),
      },
    },
    async ({
      startDateMonday,
      targetHours,
      qualitySessionsCount,
      q1Preset,
      q2Preset,
      fastingDays,
      defaultMorningTime,
      fastingAfternoonTime,
      longRunMinutes,
    }) => {
      try {
        const plan = generateWeeklyPlan({
          startDateMonday,
          targetHours,
          qualitySessionsCount,
          qualityPresets: {
            q1: q1Preset,
            q2: q2Preset,
          },
          fastingDays,
          defaultMorningTime,
          fastingAfternoonTime,
          longRunMinutes,
        });
        return jsonResult(plan);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );
}
