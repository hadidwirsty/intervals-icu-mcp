/**
 * Tools untuk custom items (custom chart, field, zones, dll) di Intervals.icu.
 */

import { z } from "zod";

import { intervalsRequest, resolveAthleteId } from "../client.js";
import { errorResult, toToolResult } from "../types.js";
import { athleteIdSchema, boundedJsonObjectSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const ITEM_TYPES = [
  "FITNESS_CHART",
  "TRACE_CHART",
  "INPUT_FIELD",
  "ACTIVITY_FIELD",
  "INTERVAL_FIELD",
  "ACTIVITY_STREAM",
  "ACTIVITY_CHART",
  "ACTIVITY_HISTOGRAM",
  "ACTIVITY_HEATMAP",
  "ACTIVITY_MAP",
  "ACTIVITY_PANEL",
  "ZONES",
] as const;

const VISIBILITY = ["PRIVATE", "FOLLOWERS", "PUBLIC"] as const;

export function registerCustomItemTools(server: McpServer): void {
  server.registerTool(
    "get_custom_items",
    {
      title: "Get Custom Items",
      description: "Ambil daftar custom item (custom chart, field, zones, dll) milik seorang athlete.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/custom-item`);
      return toToolResult(result);
    },
  );

  server.registerTool(
    "get_custom_item_by_id",
    {
      title: "Get Custom Item By ID",
      description: "Ambil detail satu custom item berdasarkan ID.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        itemId: z.number().int().positive().describe("ID custom item (bilangan bulat positif)."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ itemId, athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/custom-item/${encodeURIComponent(String(itemId))}`,
      );
      return toToolResult(result);
    },
  );

  server.registerTool(
    "create_custom_item",
    {
      title: "Create Custom Item",
      description:
        "Buat custom item baru (chart/field/zones) untuk seorang athlete. Catatan enum penting: field 'type' di dalam content untuk INPUT_FIELD/ACTIVITY_FIELD harus 'numeric' | 'text' | 'select' (bukan 'number'); field 'aggregate' harus MIN|SUM|MAX|AVERAGE (bukan AVG).",
      annotations: { readOnlyHint: false },
      inputSchema: {
        name: z.string().trim().min(1).max(200).describe("Nama custom item."),
        itemType: z.enum(ITEM_TYPES).describe("Tipe custom item."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        description: z.string().max(2000).optional().describe("Deskripsi custom item."),
        content: boundedJsonObjectSchema()
          .optional()
          .describe("Konfigurasi konten custom item (object terbatas)."),
        visibility: z.enum(VISIBILITY).optional().describe("Visibilitas: PRIVATE, FOLLOWERS, atau PUBLIC."),
      },
    },
    async ({ name, itemType, athleteId, description, content, visibility }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const body: Record<string, unknown> = { name, type: itemType };
      if (description !== undefined) body.description = description;
      if (content !== undefined) body.content = content;
      if (visibility !== undefined) body.visibility = visibility;

      const result = await intervalsRequest(`/athlete/${encodeURIComponent(id)}/custom-item`, {
        method: "POST",
        body,
      });
      return toToolResult(result);
    },
  );

  server.registerTool(
    "update_custom_item",
    {
      title: "Update Custom Item",
      description: "Update custom item yang sudah ada. Hanya field yang diisi yang akan dikirim.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        itemId: z.number().int().positive().describe("ID custom item yang diupdate."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
        name: z.string().trim().min(1).max(200).optional().describe("Nama baru."),
        itemType: z.enum(ITEM_TYPES).optional().describe("Tipe baru."),
        description: z.string().max(2000).optional().describe("Deskripsi baru."),
        content: boundedJsonObjectSchema().optional().describe("Konten baru (object terbatas)."),
        visibility: z.enum(VISIBILITY).optional().describe("Visibilitas baru."),
      },
    },
    async ({ itemId, athleteId, name, itemType, description, content, visibility }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (itemType !== undefined) body.type = itemType;
      if (description !== undefined) body.description = description;
      if (content !== undefined) body.content = content;
      if (visibility !== undefined) body.visibility = visibility;

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/custom-item/${encodeURIComponent(String(itemId))}`,
        {
          method: "PUT",
          body,
        },
      );
      return toToolResult(result);
    },
  );

  server.registerTool(
    "delete_custom_item",
    {
      title: "Delete Custom Item",
      description: "Hapus satu custom item berdasarkan ID.",
      annotations: { destructiveHint: true },
      inputSchema: {
        itemId: z.number().int().positive().describe("ID custom item yang dihapus."),
        athleteId: athleteIdSchema
          .optional()
          .describe("Athlete ID Intervals.icu. Default dari INTERVALS_ATHLETE_ID."),
      },
    },
    async ({ itemId, athleteId }) => {
      const { id, error } = resolveAthleteId(athleteId);
      if (error || !id) return errorResult(error ?? "Athlete ID tidak tersedia.");

      const result = await intervalsRequest(
        `/athlete/${encodeURIComponent(id)}/custom-item/${encodeURIComponent(String(itemId))}`,
        { method: "DELETE" },
      );
      return toToolResult(result);
    },
  );
}
