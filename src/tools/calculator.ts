/**
 * MCP Tools untuk kalkulasi fisiologis lari berbasis lokal.
 * Tidak memerlukan API call ke Intervals.icu — pure computation.
 */

import { z } from "zod";

import { errorResult, jsonResult } from "../types.js";
import { calculateNsaMatrix } from "../utils/nsa.js";
import {
  calculatePaceZones,
  calculateVdot,
  vdotFromThresholdPace,
} from "../utils/vdot.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const RACE_TIME_MMSS_REGEX = /^\d+:[0-5]\d$/;
const RACE_TIME_HHMMSS_REGEX = /^\d+:[0-5]\d:[0-5]\d$/;

/**
 * Mengkonversi string waktu race ke total detik.
 * Menerima format ketat "MM:SS" atau "HH:MM:SS" tanpa whitespace, nilai negatif, atau detik >= 60.
 * @throws {Error} jika format tidak valid atau total detik <= 0.
 */
export function parseRaceTime(timeStr: string): number {
  const safePreview = timeStr.slice(0, 32);
  if (!timeStr || (!RACE_TIME_MMSS_REGEX.test(timeStr) && !RACE_TIME_HHMMSS_REGEX.test(timeStr))) {
    throw new Error(`Format waktu tidak valid: "${safePreview}". Gunakan "MM:SS" atau "HH:MM:SS".`);
  }

  const parts = timeStr.split(":").map(Number);
  const totalSeconds =
    parts.length === 2
      ? parts[0]! * 60 + parts[1]!
      : parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;

  if (totalSeconds <= 0) {
    throw new Error(`Waktu race harus lebih dari 0 detik: "${safePreview}".`);
  }

  return totalSeconds;
}

export function registerCalculatorTools(server: McpServer): void {
  server.registerTool(
    "calculate_vdot",
    {
      title: "Calculate VDOT",
      description:
        "Hitung skor VDOT (estimasi VO₂max) dari hasil race atau sesi tempo. Formula: Jack Daniels Running Formula. Tidak memerlukan koneksi ke Intervals.icu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        raceTime: z
          .string()
          .trim()
          .max(32)
          .describe('Waktu race/tempo, format "MM:SS" atau "HH:MM:SS". Contoh: "45:00" untuk 45 menit.'),
        distanceKm: z
          .number()
          .positive()
          .optional()
          .describe("Jarak dalam kilometer, contoh: 10 untuk 10K."),
        distanceMeters: z
          .number()
          .positive()
          .optional()
          .describe("Jarak dalam meter, contoh: 10000. Diabaikan jika distanceKm ada."),
      },
    },
    async ({ raceTime, distanceKm, distanceMeters }) => {
      try {
        const meters = distanceKm !== undefined ? distanceKm * 1000 : distanceMeters;
        if (!meters) {
          return errorResult("Berikan salah satu: distanceKm atau distanceMeters.");
        }

        const totalSeconds = parseRaceTime(raceTime);
        const vdot = calculateVdot(meters, totalSeconds);

        return jsonResult({
          vdot,
          input: {
            distanceKm: meters / 1000,
            raceTime,
          },
          interpretation:
            vdot >= 70
              ? "Elite / Sub-elite"
              : vdot >= 55
                ? "Advanced / Competitive Age Grouper"
                : vdot >= 45
                  ? "Intermediate"
                  : vdot >= 35
                    ? "Beginner to Recreational"
                    : "Sedang berkembang",
        });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_pace_zones",
    {
      title: "Calculate Pace Zones",
      description:
        "Hitung zona pace latihan lari (Easy, Marathon, Threshold, Interval, Repetition) berdasarkan skor VDOT atau threshold pace. Tidak memerlukan koneksi ke Intervals.icu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        vdot: z
          .number()
          .min(30)
          .max(85)
          .optional()
          .describe("Skor VDOT (30–85). Gunakan tool calculate_vdot untuk mendapatkan nilai ini."),
        thresholdPacePerKm: z
          .string()
          .trim()
          .max(32)
          .optional()
          .describe(
            'Pace Threshold Run per kilometer, format "MM:SS". Digunakan sebagai alternatif VDOT. Contoh: "4:30".',
          ),
      },
    },
    async ({ vdot, thresholdPacePerKm }) => {
      try {
        let vdotScore = vdot;

        if (vdotScore === undefined && thresholdPacePerKm) {
          const thresholdSeconds = parseRaceTime(thresholdPacePerKm);
          vdotScore = vdotFromThresholdPace(thresholdSeconds);
          vdotScore = Math.round(vdotScore * 10) / 10;
        }

        if (vdotScore === undefined) {
          return errorResult("Berikan salah satu: vdot atau thresholdPacePerKm.");
        }

        const zones = calculatePaceZones(vdotScore);
        return jsonResult({
          vdot: vdotScore,
          zones,
          usage: {
            easy: "Lari recovery, long run. Bisa ngobrol dengan nyaman.",
            marathon: "Pace maraton target.",
            threshold: "Tempo run 20–60 menit. 'Comfortably hard'.",
            interval: "Repetisi 3–5 menit dengan recovery penuh.",
            repetition: "Sprint pendek 200–400m dengan recovery sangat panjang.",
          },
        });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_nsa_matrix",
    {
      title: "Calculate Norwegian Singles Interval Matrix",
      description:
        "Hitung matriks interval Norwegian Singles (Time-Based) resmi (§2.2): memproyeksikan target Pace (min/km) dan Power (Watt) secara deterministik untuk 6 durasi interval (1m, 3m, 5-6m, 6-8m, 10-12m, 15m) berdasarkan skor VDOT dan Critical Power atlet.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        vdot: z
          .number()
          .min(30)
          .max(85)
          .describe("Skor VDOT atlet (30–85). Dihitung dari calculate_vdot atau riwayat race/tempo."),
        criticalPowerWatts: z
          .number()
          .positive()
          .describe("Critical Power (CP) atlet dalam satuan Watt (contoh: 250)."),
      },
    },
    async ({ vdot, criticalPowerWatts }) => {
      try {
        const matrix = calculateNsaMatrix({ vdot, criticalPowerWatts });
        return jsonResult(matrix);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );
}
