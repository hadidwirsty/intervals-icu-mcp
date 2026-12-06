/**
 * Tools untuk athlete profile dan training zones di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, isApiError, resolveAthleteId } from "../client.js";
import { errorResult, toToolResult } from "../types.js";
import { athleteIdSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

function filterSportSettings(
  profile: Record<string, unknown>,
  sport: string,
): Record<string, unknown> {
  if (!Array.isArray(profile.sportSettings)) {
    return profile;
  }

  const normalizedSport = sport.trim().toLowerCase();
  const filteredSettings = profile.sportSettings.filter((setting) => {
    if (!setting || typeof setting !== "object") return false;
    const types = (setting as { types?: unknown }).types;
    return (
      Array.isArray(types) &&
      types.some((t) => typeof t === "string" && t.toLowerCase() === normalizedSport)
    );
  });

  return {
    id: profile.id,
    sport,
    sportSettings: filteredSettings,
  };
}

export function registerAthleteTools(server: McpServer): void {
  server.registerTool(
    "get_athlete_profile",
    {
      title: "Get Athlete Profile",
      description:
        "Ambil profil lengkap athlete dari Intervals.icu, termasuk FTP, LTHR, threshold pace, dan konfigurasi sport.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu (contoh: i123456, 0, self). Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}`);
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_training_zones",
    {
      title: "Get Training Zones",
      description:
        "Ambil zona latihan athlete (HR zones, power zones, pace zones) berdasarkan profil dan sport settings-nya.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        sport: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe("Filter sport tertentu, misal 'Run', 'Ride', 'Swim'. Default semua sport."),
      },
    },
    async ({ athleteId, sport }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest<Record<string, unknown>>(
        `/athlete/${encodeURIComponent(id)}`,
        { params: sport ? { sport } : undefined },
      );

      if (!isApiError(result) && sport) {
        return toToolResult(filterSportSettings(result, sport));
      }

      return toToolResult(result);
    },
  );
}
