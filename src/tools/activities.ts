/**
 * Tools untuk activities (aktivitas latihan) di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, isApiError, resolveAthleteId } from "../client.js";
import { errorResult, toToolResult } from "../types.js";
import { getDefaultDateRange } from "../utils/date.js";
import {
  athleteIdSchema,
  calendarDateSchema,
  safeResourceIdSchema,
} from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const DEFAULT_MAX_STREAM_POINTS = 500;

function pickSampleIndices(
  length: number,
  downsampleSec?: number,
  maxPoints = DEFAULT_MAX_STREAM_POINTS,
  timeArray?: number[],
): number[] {
  if (length <= 0) return [];

  let indices: number[] = [];

  if (downsampleSec && downsampleSec > 1 && timeArray && timeArray.length === length) {
    let lastSelectedTime = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < length; i++) {
      const currentTime = timeArray[i];
      if (currentTime === undefined || !Number.isFinite(currentTime)) continue;
      if (i === 0 || currentTime - lastSelectedTime >= downsampleSec) {
        indices.push(i);
        lastSelectedTime = currentTime;
      }
    }
  } else if (downsampleSec && downsampleSec > 1) {
    for (let i = 0; i < length; i += downsampleSec) {
      indices.push(i);
    }
  } else {
    for (let i = 0; i < length; i++) {
      indices.push(i);
    }
  }

  if (indices.length > maxPoints) {
    const step = Math.ceil(indices.length / maxPoints);
    indices = indices.filter((_, idx) => idx % step === 0).slice(0, maxPoints);
  }

  return indices;
}

function sampleByIndices(arr: unknown[], indices: number[]): unknown[] {
  return indices.map((idx) => arr[idx]);
}

export function downsampleActivityStreams(
  rawStreams: unknown,
  downsampleSec?: number,
  maxPoints = DEFAULT_MAX_STREAM_POINTS,
): unknown {
  if (Array.isArray(rawStreams)) {
    const timeStream = rawStreams.find(
      (s): s is { type?: string; data?: number[] } =>
        Boolean(s && typeof s === "object" && (s as { type?: unknown }).type === "time" && Array.isArray((s as { data?: unknown }).data)),
    );
    const firstWithData = rawStreams.find(
      (s): s is { data: unknown[] } =>
        Boolean(s && typeof s === "object" && Array.isArray((s as { data?: unknown }).data)),
    );

    if (!firstWithData) return rawStreams;

    const indices = pickSampleIndices(
      firstWithData.data.length,
      downsampleSec,
      maxPoints,
      timeStream?.data,
    );

    return rawStreams.map((stream) => {
      if (!stream || typeof stream !== "object") return stream;
      const record = stream as Record<string, unknown>;
      const streamData = record.data;
      if (!Array.isArray(streamData)) return stream;
      const validIndices = indices.filter((i) => i < streamData.length);
      return {
        ...record,
        data: sampleByIndices(streamData, validIndices),
      };
    });
  }

  if (rawStreams && typeof rawStreams === "object") {
    const record = rawStreams as Record<string, unknown>;
    const arrayEntries = Object.entries(record).filter(([, val]) => Array.isArray(val)) as Array<[string, unknown[]]>;
    if (arrayEntries.length === 0) return rawStreams;

    const timeEntry = record.time;
    const timeArray = Array.isArray(timeEntry)
      ? timeEntry.filter((v): v is number => typeof v === "number")
      : undefined;
    const maxLen = Math.max(...arrayEntries.map(([, arr]) => arr.length));
    const indices = pickSampleIndices(
      maxLen,
      downsampleSec,
      maxPoints,
      timeArray && timeArray.length === maxLen ? timeArray : undefined,
    );

    const sampled: Record<string, unknown> = { ...record };
    for (const [key, arr] of arrayEntries) {
      const validIndices = indices.filter((i) => i < arr.length);
      sampled[key] = sampleByIndices(arr, validIndices);
    }
    return sampled;
  }

  return rawStreams;
}

export function registerActivityTools(server: McpServer): void {
  server.registerTool(
    "get_activities",
    {
      title: "Get Activities",
      description:
        "Ambil daftar aktivitas latihan seorang athlete dari Intervals.icu dalam rentang tanggal tertentu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu (contoh: i123456, 0, self). Default dari INTERVALS_ATHLETE_ID."),
        startDate: calendarDateSchema
          .optional()
          .describe("Tanggal mulai, format YYYY-MM-DD. Default 30 hari lalu."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir, format YYYY-MM-DD. Default hari ini."),
        limit: z.number().int().positive().max(200).optional().describe("Jumlah maksimum aktivitas. Default 10."),
      },
    },
    async ({ athleteId, startDate, endDate, limit }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const defaultRange = getDefaultDateRange(30);
      const oldest = startDate ?? defaultRange.oldest;
      const newest = endDate ?? defaultRange.newest;

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/activities`, {
        params: { oldest, newest, limit: limit ?? 10 },
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_activity_details",
    {
      title: "Get Activity Details",
      description: "Ambil detail lengkap satu aktivitas berdasarkan activity ID.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        activityId: safeResourceIdSchema.describe("Activity ID Intervals.icu."),
      },
    },
    async ({ activityId }) => {
      const result = await intervalsRequest(`/activity/${encodeURIComponent(activityId)}`);
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_activity_intervals",
    {
      title: "Get Activity Intervals",
      description: "Ambil data interval/lap (power, HR, pace per segmen) dari satu aktivitas.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        activityId: safeResourceIdSchema.describe("Activity ID Intervals.icu."),
      },
    },
    async ({ activityId }) => {
      const result = await intervalsRequest(`/activity/${encodeURIComponent(activityId)}/intervals`);
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_activity_streams",
    {
      title: "Get Activity Streams",
      description:
        "Ambil data time-series (streams) dari satu aktivitas (power, HR, cadence, altitude, distance, velocity) dengan dukungan downsampling dan batas jumlah titik.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        activityId: safeResourceIdSchema.describe("Activity ID Intervals.icu."),
        streamTypes: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .optional()
          .describe(
            "Comma-separated stream types, contoh: 'time,watts,heartrate,cadence,altitude,distance,velocity_smooth'. Default ke set umum ini.",
          ),
        downsampleSec: z
          .number()
          .int()
          .min(1)
          .max(60)
          .optional()
          .describe("Interval downsampling dalam detik (1–60) untuk mengurangi ukuran payload stream."),
        maxPoints: z
          .number()
          .int()
          .min(10)
          .max(5000)
          .optional()
          .default(DEFAULT_MAX_STREAM_POINTS)
          .describe("Batas maksimum titik per stream yang dikembalikan (default: 500, maks: 5000)."),
      },
    },
    async ({ activityId, streamTypes, downsampleSec, maxPoints }) => {
      const types = streamTypes ?? "time,watts,heartrate,cadence,altitude,distance,velocity_smooth";
      const result = await intervalsRequest(`/activity/${encodeURIComponent(activityId)}/streams`, {
        params: { types },
      });
      if (isApiError(result)) {
        return toToolResult(result);
      }
      return toToolResult(downsampleActivityStreams(result, downsampleSec, maxPoints));
    },
  );

  server.registerTool(
    "get_activity_messages",
    {
      title: "Get Activity Messages",
      description: "Ambil catatan/komentar (messages) pada satu aktivitas.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        activityId: safeResourceIdSchema.describe("Activity ID Intervals.icu."),
      },
    },
    async ({ activityId }) => {
      const result = await intervalsRequest(`/activity/${encodeURIComponent(activityId)}/messages`);
      return toToolResult(result);
    },
  );

  server.registerTool(
    "add_activity_message",
    {
      title: "Add Activity Message",
      description: "Tambahkan catatan/komentar baru ke sebuah aktivitas.",
      annotations: { readOnlyHint: false, idempotentHint: false },
      inputSchema: {
        activityId: safeResourceIdSchema.describe("Activity ID Intervals.icu."),
        content: z.string().trim().min(1).max(2000).describe("Isi pesan/catatan (maks 2000 karakter)."),
      },
    },
    async ({ activityId, content }) => {
      const result = await intervalsRequest(`/activity/${encodeURIComponent(activityId)}/messages`, {
        method: "POST",
        body: { content },
      });
      return toToolResult(result);
    },
  );
}
