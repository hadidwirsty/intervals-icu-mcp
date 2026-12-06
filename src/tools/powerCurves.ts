/**
 * Tools untuk power curves (best power per durasi) di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, isApiError, resolveAthleteId } from "../client.js";
import { config } from "../config.js";
import { errorResult, toToolResult } from "../types.js";
import { InMemoryCache } from "../utils/cache.js";
import { athleteIdSchema, calendarDateSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const POWER_CURVE_CACHE_TTL_MS = 60 * 60 * 1000; // 60 menit
const powerCurveCache = new InMemoryCache<unknown>();

export function registerPowerCurveTools(server: McpServer): void {
  server.registerTool(
    "get_athlete_power_curves",
    {
      title: "Get Athlete Power Curves",
      description:
        "Ambil power curve (best power per durasi, dalam watt) seorang athlete untuk musim ini/lalu, dan/atau rentang tanggal custom.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        activityType: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe("Tipe aktivitas, contoh: Ride, Run, VirtualRide. Default 'Ride'."),
        durations: z
          .array(z.number().int().positive().max(86_400))
          .max(50)
          .optional()
          .describe("Durasi dalam detik (maks 50 item)."),
        indoorOutdoor: z.enum(["indoor", "outdoor"]).optional().describe("Filter lokasi aktivitas."),
        startDate: calendarDateSchema
          .optional()
          .describe("Tanggal mulai custom range YYYY-MM-DD (harus dipasangkan dengan endDate)."),
        endDate: calendarDateSchema
          .optional()
          .describe("Tanggal akhir custom range YYYY-MM-DD (harus dipasangkan dengan startDate)."),
        thisSeason: z.boolean().optional().describe("Sertakan curve musim ini. Default true."),
        lastSeason: z.boolean().optional().describe("Sertakan curve musim lalu. Default true."),
      },
    },
    async ({
      athleteId,
      activityType,
      durations,
      indoorOutdoor,
      startDate,
      endDate,
      thisSeason,
      lastSeason,
    }) => {
      if (!config.apiKey) {
        return errorResult("API key tidak tersedia. Set environment variable INTERVALS_API_KEY.");
      }

      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      if ((startDate === undefined) !== (endDate === undefined)) {
        return errorResult("startDate dan endDate harus diisi berdua untuk custom date range.");
      }

      const curves: string[] = [];
      if (thisSeason ?? true) curves.push("s0");
      if (lastSeason ?? true) curves.push("s1");
      if (startDate && endDate) curves.push(`r.${startDate}.${endDate}`);

      if (curves.length === 0) {
        return errorResult("Minimal satu curve harus dipilih (thisSeason, lastSeason, atau date range).");
      }

      const cacheKey = `power_curve:${id}:${activityType ?? "Ride"}:${curves.join(",")}:${indoorOutdoor ?? "all"}`;
      const cached = powerCurveCache.get(cacheKey);
      if (cached !== undefined) {
        if (durations && durations.length > 0) {
          return toToolResult({ requestedDurations: durations, curves: cached });
        }
        return toToolResult(cached);
      }

      const params: Record<string, string | number | boolean | string[]> = {
        curves,
        type: activityType ?? "Ride",
        includeRanks: false,
      };
      if (indoorOutdoor) {
        params.filters = JSON.stringify([{ field_id: "indoor", value: indoorOutdoor, id: 1 }]);
      }

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/power-curves`, {
        params,
      });

      if (!isApiError(result)) {
        powerCurveCache.set(cacheKey, result, POWER_CURVE_CACHE_TTL_MS);
      }

      if (durations && durations.length > 0 && !isApiError(result)) {
        return toToolResult({ requestedDurations: durations, curves: result });
      }
      return toToolResult(result);
    },
  );
}
