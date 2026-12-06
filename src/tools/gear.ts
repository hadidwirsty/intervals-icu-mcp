/**
 * Tools untuk gear catalog (sepeda, sepatu, dll) di Intervals.icu.
 */

import { intervalsRequest, isApiError, resolveAthleteId } from "../client.js";
import { config } from "../config.js";
import { errorResult, toToolResult } from "../types.js";
import { InMemoryCache } from "../utils/cache.js";
import { athleteIdSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const GEAR_CACHE_TTL_MS = 30 * 60 * 1000; // 30 menit
const gearCache = new InMemoryCache<unknown>();

export function registerGearTools(server: McpServer): void {
  server.registerTool(
    "get_gear_list",
    {
      title: "Get Gear List",
      description: "Ambil katalog gear (sepeda, sepatu, dll) beserta statistik dasarnya untuk seorang athlete.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ athleteId }) => {
      if (!config.apiKey) {
        return errorResult("API key tidak tersedia. Set environment variable INTERVALS_API_KEY.");
      }

      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const cacheKey = `get_gear_list:${id}`;
      const cached = gearCache.get(cacheKey);
      if (cached !== undefined) {
        return toToolResult(cached);
      }

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/gear`);
      if (!isApiError(result)) {
        gearCache.set(cacheKey, result, GEAR_CACHE_TTL_MS);
      }
      return toToolResult(result);
    },
  );
}
