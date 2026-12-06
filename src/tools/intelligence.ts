/**
 * MCP Tools untuk Endurance Intelligence Suite (pure computation & analytics).
 */

import { z } from "zod";

import { errorResult, jsonResult } from "../types.js";
import { analyzeCardiacDrift } from "../utils/drift.js";
import { calculateRaceFuelingPlan } from "../utils/fueling.js";
import {
  calculateHaddZones,
  diagnoseAerobicBase,
  estimateAerobicThresholdProxy,
} from "../utils/hadd.js";
import { calculateTaperPlan, predictRaceTime } from "../utils/race.js";
import { calculateReadinessScore, calculateRhrBaseline } from "../utils/readiness.js";
import { calendarDateSchema } from "../utils/schemas.js";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerIntelligenceTools(server: McpServer): void {
  server.registerTool(
    "predict_race_time",
    {
      title: "Predict Race Time",
      description:
        "Memprediksi estimasi waktu finish & pace race (5K, 10K, Half Marathon, Full Marathon, atau jarak kustom) berbasis VDOT dengan koreksi CTL (kebugaran) & TSB (kesiapan).",
      annotations: { readOnlyHint: true },
      inputSchema: {
        vdot: z.number().min(20).max(90).describe("Nilai VDOT atlet (20–90, misal 50)."),
        targetDistanceKm: z
          .number()
          .positive()
          .max(250)
          .describe("Jarak race dalam kilometer (maks 250 km, misal 21.0975 untuk Half Marathon)."),
        ctl: z.number().min(0).max(300).optional().describe("Nilai kebugaran kronis (CTL 42d). Default 50."),
        tsb: z.number().min(-200).max(150).optional().describe("Nilai kesiapan akut (TSB/Form). Default 0."),
      },
    },
    async ({ vdot, targetDistanceKm, ctl, tsb }) => {
      try {
        const result = predictRaceTime({ vdot, targetDistanceKm, ctl, tsb });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_taper_plan",
    {
      title: "Calculate Taper Plan",
      description:
        "Menghitung jadwal dan pola tapering (A-Taper full 10-14d, B-Taper mini 4-6d, atau C-Taper no taper/workout swap) untuk memuncakkan kesiapan fisik (TSB Freshness) di hari Race.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        raceDate: calendarDateSchema.describe("Tanggal race format YYYY-MM-DD."),
        currentCtl: z.number().min(0).max(300).describe("CTL atlet saat ini."),
        currentTsb: z.number().min(-200).max(150).describe("TSB atlet saat ini."),
        taperWeeks: z
          .union([z.literal(2), z.literal(3)])
          .optional()
          .describe("Durasi minggu tapering untuk Race A (2 atau 3 minggu). Default 2."),
        racePriority: z
          .enum(["A", "B", "C"])
          .optional()
          .describe(
            "Kategori prioritas race: A (Target Utama, Full Taper 10-14d), B (Tune-Up / CP Test, Mini Taper 4-6d), C (Training Run / Simulasi Logistik, No Taper / Swap Workout). Default 'A'.",
          ),
      },
    },
    async ({ raceDate, currentCtl, currentTsb, taperWeeks, racePriority }) => {
      try {
        const result = calculateTaperPlan({ raceDate, currentCtl, currentTsb, taperWeeks, racePriority });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "analyze_cardiac_drift",
    {
      title: "Analyze Cardiac Drift",
      description:
        "Menganalisis stream telemetri (HR vs Power/Speed) untuk menghitung Efficiency Factor (EF) paruh 1 vs paruh 2 dan persentase Aerobic Decoupling.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        heartrateStream: z
          .array(z.number().finite())
          .max(50_000)
          .describe("Array time-series Heart Rate (bpm, maks 50.000 data point)."),
        powerOrSpeedStream: z
          .array(z.number().finite())
          .max(50_000)
          .describe("Array time-series Power (Watt) atau Speed (m/s, maks 50.000 data point)."),
      },
    },
    async ({ heartrateStream, powerOrSpeedStream }) => {
      try {
        const result = analyzeCardiacDrift({ heartrateStream, powerOrSpeedStream });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_readiness_score",
    {
      title: "Calculate Readiness Score",
      description:
        "Memetakan TSB, ACWR, Sleep Score, Garmin Body Battery, HRV, HRV Status, dan RHR Spike ke dalam Skor Kesiapan Terpadu 0-100% (GREEN, YELLOW, RED).",
      annotations: { readOnlyHint: true },
      inputSchema: {
        tsb: z.number().min(-200).max(150).describe("Nilai TSB/Form atlet terkini."),
        acwr: z.number().min(0).max(5).describe("Nilai Acute:Chronic Workload Ratio terkini."),
        sleepScore: z.number().min(0).max(100).optional().describe("Skor kualitas tidur 0-100."),
        hrv: z.number().positive().max(300).optional().describe("Nilai HRV rMSSD (ms)."),
        restingHr: z.number().min(25).max(150).optional().describe("Denyut jantung istirahat harian terkini."),
        baselineRestingHr: z.number().min(25).max(150).optional().describe("Baseline RHR normal atlet (legacy scalar)."),
        rhrBaseline: z
          .object({
            low: z.number().min(25).max(150).describe("Batas bawah rentang normal RHR."),
            high: z.number().min(25).max(150).describe("Batas atas rentang normal RHR."),
            avg7d: z.number().min(25).max(150).optional().describe("Rata-rata RHR 7 hari terakhir."),
            avg28d: z.number().min(25).max(150).optional().describe("Rata-rata RHR 4 minggu (28 hari) terakhir."),
            avg1y: z.number().min(25).max(150).optional().describe("Rata-rata RHR 1 tahun terakhir."),
          })
          .optional()
          .describe("Rentang baseline dinamis RHR (seperti range Overnight HRV Garmin)."),
        bodyBattery: z.number().min(0).max(100).optional().describe("Level Garmin Body Battery saat bangun / terkini (0-100)."),
        hrvStatus: z.enum(["BALANCED", "UNBALANCED", "LOW"]).optional().describe("Status resmi overnight HRV dari Garmin Connect."),
      },
    },
    async (input) => {
      try {
        const result = calculateReadinessScore(input);
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_rhr_baseline",
    {
      title: "Calculate RHR Baseline",
      description:
        "Menghitung rentang baseline dinamis RHR normal (low, high, rata-rata 7 hari, 4 minggu, 1 tahun) dan status (BALANCED, ELEVATED, SPIKE_RED_FLAG, SUPPRESSED) dari riwayat resting HR.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        rhrHistory: z
          .array(z.union([z.number(), z.object({ restingHR: z.number().nullable().optional() })]))
          .max(1_000)
          .describe("Array riwayat nilai RHR (maks 1.000 entri; angka murni atau objek harian dari get_wellness_data)."),
        currentRhr: z
          .number()
          .min(25)
          .max(150)
          .optional()
          .describe("Nilai Resting Heart Rate hari ini untuk dievaluasi statusnya terhadap baseline range."),
      },
    },
    async ({ rhrHistory, currentRhr }) => {
      try {
        const result = calculateRhrBaseline(rhrHistory, currentRhr);
        if (!result) {
          return errorResult("Data riwayat RHR tidak valid atau kosong.");
        }
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_race_fueling",
    {
      title: "Calculate Race Fueling Plan",
      description:
        "Menghitung strategi nutrisi perlombaan adaptif multi-jarak berbasis gel energi (dual-carb), estimasi laju keringat & hidrasi iklim tropis, serta strategi pacing KM-by-KM berbasis Critical Power dan VDOT / target waktu.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        raceDistanceKm: z
          .number()
          .positive()
          .max(250)
          .optional()
          .describe("Jarak lomba dalam kilometer (maks 250 km, default 21.0975 km)."),
        predictedTimeMinutes: z
          .number()
          .positive()
          .max(3_000)
          .optional()
          .describe("Estimasi waktu tempuh lomba dalam menit (misal 138 untuk 2h18m)."),
        athleteWeightKg: z
          .number()
          .positive()
          .max(250)
          .optional()
          .describe("Berat badan atlet dalam kg (default: 70 kg)."),
        temperatureCelsius: z
          .number()
          .min(-20)
          .max(55)
          .optional()
          .describe("Estimasi suhu rata-rata saat lomba dalam derajat Celsius (default: 26°C)."),
        relativeHumidityPct: z
          .number()
          .min(0)
          .max(100)
          .optional()
          .describe("Estimasi kelembapan relatif saat lomba dalam persen (default: 80%)."),
        criticalPowerWatts: z
          .number()
          .positive()
          .max(1_000)
          .optional()
          .describe("Critical Power (CP) atlet dalam Watt (default: 250 W)."),
        vdot: z.number().min(20).max(90).optional().describe("Skor VDOT atlet (20–90)."),
      },
    },
    async (input) => {
      try {
        const result = calculateRaceFuelingPlan(input);
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "diagnose_aerobic_base",
    {
      title: "Diagnose Aerobic Base",
      description:
        "Mendiagnosa kematangan sistem aerobik pelari via Frank Horwill's Rule (+10 s/km per doubling distance) dan Uphill Athlete 10% Rule ((AnT - AeT)/AnT <= 10%), mendeteksi Aerobic Deficiency Syndrome (ADS), serta memproyeksikan target lomba.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        shorterDistanceKm: z.number().positive().max(250).describe("Jarak lomba pertama (yang lebih pendek), misal 5 untuk 5K."),
        shorterTimeSeconds: z.number().positive().describe("Waktu tempuh lomba pertama dalam total detik, misal 1200 untuk 20:00."),
        shorterRaceName: z.string().trim().max(100).optional().describe("Nama/label lomba pertama (misal '5K Baseline')."),
        longerDistanceKm: z.number().positive().max(250).describe("Jarak lomba kedua (yang lebih panjang), misal 10 untuk 10K."),
        longerTimeSeconds: z.number().positive().describe("Waktu tempuh lomba kedua dalam total detik, misal 2500 untuk 41:40."),
        longerRaceName: z.string().trim().max(100).optional().describe("Nama/label lomba kedua (misal '10K Race')."),
        targetRaceDistanceKm: z
          .number()
          .positive()
          .max(250)
          .optional()
          .describe("Jarak lomba target yang ingin diproyeksikan (misal 21.0975 untuk Half Marathon)."),
        aerobicThresholdHr: z
          .number()
          .min(100)
          .max(220)
          .optional()
          .describe("Denyut jantung ambang aerobik atlet (AeT / LT1) dalam bpm untuk evaluasi Uphill Athlete 10% Rule."),
        anaerobicThresholdHr: z
          .number()
          .min(120)
          .max(220)
          .optional()
          .describe("Denyut jantung ambang anaerobik atlet (AnT / LT2 / LTHR) dalam bpm untuk evaluasi Uphill Athlete 10% Rule."),
      },
    },
    async ({
      shorterDistanceKm,
      shorterTimeSeconds,
      shorterRaceName,
      longerDistanceKm,
      longerTimeSeconds,
      longerRaceName,
      targetRaceDistanceKm,
      aerobicThresholdHr,
      anaerobicThresholdHr,
    }) => {
      try {
        const result = diagnoseAerobicBase({
          shorterRace: {
            distanceKm: shorterDistanceKm,
            timeSeconds: shorterTimeSeconds,
            name: shorterRaceName,
          },
          longerRace: {
            distanceKm: longerDistanceKm,
            timeSeconds: longerTimeSeconds,
            name: longerRaceName,
          },
          targetRaceDistanceKm,
          aerobicThresholdHr,
          anaerobicThresholdHr,
        });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "calculate_hadd_zones",
    {
      title: "Calculate Hadd Zones",
      description:
        "Menghitung zona denyut jantung latihan Hadd (Easy <= HRmax - 50, Start Threshold ~ HRmax - 35, Marathon HR ~ HRmax - 25..30) serta menyusun protokol tes bertingkat 5x 2400m Step Test dan aturan progresi bertahap ('Toothpaste Periodization').",
      annotations: { readOnlyHint: true },
      inputSchema: {
        hrMax: z.number().min(140).max(230).describe("Denyut jantung maksimum aktual terukur atlet (bpm). Contoh: 207."),
        restingHr: z.number().min(25).max(150).optional().describe("Denyut jantung istirahat atlet (RHR) jika tersedia. Contoh: 46."),
      },
    },
    async ({ hrMax, restingHr }) => {
      try {
        const result = calculateHaddZones({ hrMax, restingHr });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.registerTool(
    "estimate_aerobic_threshold",
    {
      title: "Estimate Aerobic Threshold",
      description:
        "Memperkirakan rentang denyut jantung Ambang Aerobik (AeT / LT1) atlet tanpa uji jarum laktat di laboratorium, memadukan formula Hadd (HRmax - 50 bpm), rentang 72-76% HRmax, dan target minimal 90% LTHR untuk memenuhi Uphill Athlete 10% Rule.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        hrMax: z.number().min(140).max(230).describe("Denyut jantung maksimum aktual terukur atlet (bpm). Contoh: 190."),
        lthr: z.number().min(120).max(220).optional().describe("Ambang laktat / denyut anaerobik (AnT / LTHR) jika tersedia. Contoh: 168."),
        restingHr: z.number().min(25).max(150).optional().describe("Denyut jantung istirahat (RHR). Contoh: 55."),
      },
    },
    async ({ hrMax, lthr, restingHr }) => {
      try {
        const result = estimateAerobicThresholdProxy({ hrMax, lthr, restingHr });
        return jsonResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );
}
