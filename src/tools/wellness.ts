/**
 * Tools untuk wellness data (HRV, sleep, resting HR, subjective scores, dll) di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, resolveAthleteId } from "../client.js";
import { errorResult, toToolResult } from "../types.js";
import { getDefaultDateRange } from "../utils/date.js";
import { athleteIdSchema, calendarDateSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerWellnessTools(server: McpServer): void {
  server.registerTool(
    "get_wellness_data",
    {
      title: "Get Wellness Data",
      description:
        "Ambil data wellness harian athlete (training metrics, HRV, resting HR, sleep, subjective scores, dll) dalam rentang tanggal tertentu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        startDate: calendarDateSchema
          .optional()
          .describe("Tanggal mulai, format YYYY-MM-DD. Default 30 hari lalu."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir, format YYYY-MM-DD. Default hari ini."),
      },
    },
    async ({ athleteId, startDate, endDate }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const defaultRange = getDefaultDateRange(30);
      const oldest = startDate ?? defaultRange.oldest;
      const newest = endDate ?? defaultRange.newest;

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/wellness`, {
        params: { oldest, newest },
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_fitness_chart",
    {
      title: "Get Fitness Chart (CTL/ATL/TSB)",
      description:
        "Ambil time-series data beban latihan (CTL, ATL, TSB, Ramp Rate, eFTP) athlete dalam rentang tanggal. Berguna untuk analisis periodisasi dan perencanaan taper.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        startDate: calendarDateSchema
          .optional()
          .describe("Tanggal mulai, format YYYY-MM-DD. Default 90 hari lalu."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir, format YYYY-MM-DD. Default hari ini."),
        cols: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .optional()
          .describe(
            "Kolom yang diinginkan (comma-separated). Default: 'ctl,atl,tsb,rampRate,eftp'. Pilihan lain: ctlLoad, atlLoad.",
          ),
      },
    },
    async ({ athleteId, startDate, endDate, cols }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const defaultRange = getDefaultDateRange(90);
      const oldest = startDate ?? defaultRange.oldest;
      const newest = endDate ?? defaultRange.newest;
      const columns = cols ?? "ctl,atl,tsb,rampRate,eftp";

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/wellness`, {
        params: { oldest, newest, cols: columns },
      });
      return toToolResult(result);
    },
  );
}
