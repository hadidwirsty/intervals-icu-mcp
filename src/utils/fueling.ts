/**
 * Pure Engine: Race Day & Fueling Execution Planner.
 *
 * Mengoptimalkan strategi nutrisi perlombaan (5K / 10K / Half Marathon / Marathon)
 * dengan spesifikasi gel karbohidrat dual-source, estimasi laju keringat iklim tropis,
 * serta segmentasi pacing dinamis berbasis Critical Power dan VDOT / target waktu lomba.
 */

import { formatHMS, formatMMSS } from "./formatters.js";
import { solveRaceTimeFromVdot } from "./race.js";

export interface EnergyGelSpec {
  name: string;
  carbsGrams: number;
  maltodextrinGrams: number;
  dextroseGrams: number;
  details: string;
}

export const EJ_SPORT_GEL: EnergyGelSpec = {
  name: "EJ Sport",
  carbsGrams: 30,
  maltodextrinGrams: 12,
  dextroseGrams: 18,
  details:
    "12g Maltodextrin + 18g Dextrose (Dual-Carb), 100mg L-Carnitine, Vitamin B Complex (B3 15mg, B6 1.2mg, B5 5mg).",
};

export interface RaceFuelingInput {
  raceName?: string;
  raceDistanceKm?: number;
  predictedTimeMinutes?: number;
  athleteWeightKg?: number;
  temperatureCelsius?: number;
  relativeHumidityPct?: number;
  criticalPowerWatts?: number;
  vdot?: number;
  gelSpec?: EnergyGelSpec;
}

export interface FuelingMilestone {
  timing: string;
  distanceKm?: number;
  action: string;
  carbsGrams: number;
  fluidMl: number;
  sodiumMg: number;
  tacticalNote: string;
}

export interface PacingSegment {
  segment: string;
  title: string;
  paceRangeFormatted: string;
  powerWattsRange: { min: number; max: number };
  powerPercentageRange: { min: number; max: number };
  focus: string;
}

export interface RaceFuelingPlanResult {
  raceName: string;
  raceDistanceKm: number;
  predictedTimeMinutes: number;
  predictedTimeFormatted: string;
  hourlyCarbsTargetGrams: number;
  totalCarbsPlannedGrams: number;
  estimatedSweatRateMlPerHour: number;
  targetFluidIntakeMlPerHour: number;
  targetSodiumMgPerHour: number;
  gelBrand: string;
  gelCount: number;
  fuelingSchedule: FuelingMilestone[];
  pacingStrategy: PacingSegment[];
  climateContext: {
    temperatureCelsius: number;
    relativeHumidityPct: number;
    heatRisk: "LOW" | "MODERATE" | "HIGH";
    notes: string[];
  };
}

function formatMinutesToTime(minutes: number): string {
  return formatHMS(minutes * 60, { style: "compact", alwaysShowHours: true });
}

function formatPaceRange(fastSecPerKm: number, slowSecPerKm: number): string {
  const safeFast = Math.max(120, Math.min(fastSecPerKm, slowSecPerKm));
  const safeSlow = Math.max(safeFast, Math.max(120, slowSecPerKm));
  return `${formatMMSS(safeFast)}–${formatMMSS(safeSlow)} /km`;
}

function buildPowerRange(
  cp: number,
  minPct: number,
  maxPct: number,
): { min: number; max: number } {
  return {
    min: Math.round(cp * (minPct / 100)),
    max: Math.round(cp * (maxPct / 100)),
  };
}

export function calculateRaceFuelingPlan(input: RaceFuelingInput = {}): RaceFuelingPlanResult {
  const raceDistanceKm = input.raceDistanceKm ?? 21.0975;
  if (!Number.isFinite(raceDistanceKm) || raceDistanceKm <= 0) {
    throw new RangeError("raceDistanceKm harus bilangan positif > 0.");
  }

  const raceName =
    input.raceName ??
    (raceDistanceKm <= 7
      ? "5K Race"
      : raceDistanceKm <= 14
        ? "10K Race"
        : raceDistanceKm <= 25
          ? "Half Marathon"
          : "Full Marathon");

  const defaultTimeMinutes =
    raceDistanceKm <= 7
      ? 31
      : raceDistanceKm <= 14
        ? 64
        : raceDistanceKm <= 25
          ? 138
          : 270;

  const predictedTimeMinutes =
    input.predictedTimeMinutes ??
    (input.vdot !== undefined && Number.isFinite(input.vdot) && input.vdot > 0
      ? Number((solveRaceTimeFromVdot(raceDistanceKm * 1000, input.vdot) / 60).toFixed(1))
      : defaultTimeMinutes);

  const {
    athleteWeightKg = 70,
    temperatureCelsius = 26,
    relativeHumidityPct = 80,
    criticalPowerWatts = 250,
    gelSpec = EJ_SPORT_GEL,
  } = input;

  if (!Number.isFinite(athleteWeightKg) || athleteWeightKg <= 0) {
    throw new RangeError("athleteWeightKg harus bilangan positif > 0.");
  }
  if (!Number.isFinite(predictedTimeMinutes) || predictedTimeMinutes <= 0) {
    throw new RangeError("predictedTimeMinutes harus bilangan positif > 0.");
  }
  if (!Number.isFinite(criticalPowerWatts) || criticalPowerWatts <= 0) {
    throw new RangeError("criticalPowerWatts harus bilangan positif > 0.");
  }

  // 1. Estimasi Laju Keringat (Sweat Rate) & Hidrasi Tropis
  const tempDelta = Math.max(0, temperatureCelsius - 20);
  const tempFactor = 1 + tempDelta * 0.035;
  const rawSweatRate = athleteWeightKg * 10 * tempFactor;
  const estimatedSweatRateMlPerHour = Math.round(rawSweatRate / 10) * 10;

  const targetFluidIntakeMlPerHour = 600;
  const targetSodiumMgPerHour = 400;

  // 2. Rencana Nutrisi Karbohidrat Gel & Segmentasi Pacing Dinamis
  const cp = criticalPowerWatts;
  const targetPaceSec = (predictedTimeMinutes * 60) / raceDistanceKm;
  let gelCount: number;
  let fuelingSchedule: FuelingMilestone[];
  let pacingStrategy: PacingSegment[];

  if (raceDistanceKm <= 7) {
    gelCount = 1;
    fuelingSchedule = [
      {
        timing: "T-15m",
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 50,
        tacticalNote:
          "Konsumsi 15 menit sebelum start untuk mengisi glukosa darah awal. Intra-race tidak memerlukan asupan gel tambahan.",
      },
    ];
    pacingStrategy = [
      {
        segment: "KM 1",
        title: "Controlled Acceleration",
        paceRangeFormatted: formatPaceRange(targetPaceSec + 4, targetPaceSec + 12),
        powerWattsRange: buildPowerRange(cp, 90, 93),
        powerPercentageRange: { min: 90, max: 93 },
        focus: "Hindari sprint prematur di kerumunan start. Bangun ritme kadens tinggi secara bertahap.",
      },
      {
        segment: "KM 2 - 4",
        title: "Threshold Cadence Cruise",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 4, targetPaceSec + 4),
        powerWattsRange: buildPowerRange(cp, 94, 97),
        powerPercentageRange: { min: 94, max: 97 },
        focus: "Zona kerja utama. Pertahankan kadens stabil ≥ 175 rpm dengan kontrol postur tegak.",
      },
      {
        segment: "KM 5",
        title: "All-Out Finish Kick",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 15, targetPaceSec - 5),
        powerWattsRange: buildPowerRange(cp, 98, 102),
        powerPercentageRange: { min: 98, max: 102 },
        focus: "Keluarkan seluruh kapasitas anaerobik cadangan menuju garis finish.",
      },
    ];
  } else if (raceDistanceKm <= 14) {
    gelCount = 2;
    const midKm = Math.round(raceDistanceKm / 2);
    const midMinute = Math.round(predictedTimeMinutes / 2);
    fuelingSchedule = [
      {
        timing: "T-15m",
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 50,
        tacticalNote:
          "Konsumsi 15 menit sebelum start. Memastikan glukosa darah awal siap tanpa risiko lonjakan insulin prematur.",
      },
      {
        timing: `KM ${midKm} (~${midMinute}m)`,
        distanceKm: midKm,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 120–150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 130,
        sodiumMg: 100,
        tacticalNote:
          `Water Station pertengahan rute (KM ${midKm}). Booster glukosa cepat untuk menjaga stabilitas ritme di paruh kedua lomba.`,
      },
    ];
    pacingStrategy = [
      {
        segment: "KM 1 - 2",
        title: "Calm Adrenaline Guard",
        paceRangeFormatted: formatPaceRange(targetPaceSec + 6, targetPaceSec + 12),
        powerWattsRange: buildPowerRange(cp, 88, 91),
        powerPercentageRange: { min: 88, max: 91 },
        focus:
          "Tahan nafsu di awal. Jangan terbawa arus cepat pelari lain. Biarkan denyut jantung beradaptasi secara bertahap.",
      },
      {
        segment: "KM 3 - 8",
        title: `Target Rhythm (~${formatMMSS(targetPaceSec)} /km)`,
        paceRangeFormatted: formatPaceRange(targetPaceSec - 3, targetPaceSec + 3),
        powerWattsRange: buildPowerRange(cp, 92, 95),
        powerPercentageRange: { min: 92, max: 95 },
        focus:
          "Irama kerja target utama. Jaga kadens stabil ≥ 175 rpm untuk melindungi stabilitas lumbar dan ambil hidrasi di water station pertengahan rute.",
      },
      {
        segment: "KM 9 - 10",
        title: "Negative Split Finish Kick",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 12, targetPaceSec - 4),
        powerWattsRange: buildPowerRange(cp, 95, 98),
        powerPercentageRange: { min: 95, max: 98 },
        focus:
          "Buka langkah secara progresif di 2 kilometer penutup hingga garis finish tanpa merusak postur lari.",
      },
    ];
  } else if (raceDistanceKm <= 25) {
    gelCount = 4;
    fuelingSchedule = [
      {
        timing: "T-15m",
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 50,
        tacticalNote:
          "Konsumsi 15 menit sebelum start. Memastikan ketersediaan glukosa darah awal tanpa memicu insulin shock prematur.",
      },
      {
        timing: `KM 6 (~${Math.round(predictedTimeMinutes * (6 / raceDistanceKm))}m)`,
        distanceKm: 6,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 120–150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 130,
        sodiumMg: 100,
        tacticalNote:
          "Ambil air di Water Station KM 6–7. Telan gel bersama air mineral untuk mempercepat pengosongan lambung (gastric emptying).",
      },
      {
        timing: `KM 12 (~${Math.round(predictedTimeMinutes * (12 / raceDistanceKm))}m)`,
        distanceKm: 12,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 120–150ml air / isotonik`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 140,
        sodiumMg: 150,
        tacticalNote:
          "Titik krusial pertengahan rute: Mencegah penurunan glikogen otot sebelum memasuki fase penentu akhir. Minum isotonik jika tersedia.",
      },
      {
        timing: `KM 17 (~${Math.round(predictedTimeMinutes * (17 / raceDistanceKm))}m)`,
        distanceKm: 17,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 100ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 100,
        sodiumMg: 100,
        tacticalNote:
          "Booster dorongan akhir untuk 4 kilometer penutup menuju garis finish.",
      },
    ];
    pacingStrategy = [
      {
        segment: "KM 1 - 3",
        title: "Calm Adrenaline Guard",
        paceRangeFormatted: formatPaceRange(targetPaceSec + 8, targetPaceSec + 18),
        powerWattsRange: buildPowerRange(cp, 87, 90),
        powerPercentageRange: { min: 87, max: 90 },
        focus:
          "Jangan terbawa euforia kerumunan start. Biarkan denyut jantung (HR) beradaptasi secara bertahap tanpa lonjakan asam laktat prematur.",
      },
      {
        segment: "KM 4 - 17",
        title: "Sub-Threshold Cruise Control",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 4, targetPaceSec + 5),
        powerWattsRange: buildPowerRange(cp, 92, 94),
        powerPercentageRange: { min: 92, max: 94 },
        focus:
          "Zona target utama Sub-Threshold. Pertahankan kadens stabil >= 175 rpm untuk melindungi stabilitas lumbar. Ambil hidrasi di setiap water station.",
      },
      {
        segment: "KM 18 - 21.1",
        title: "Empty the Tank Finish",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 14, targetPaceSec - 5),
        powerWattsRange: buildPowerRange(cp, 94, 97),
        powerPercentageRange: { min: 94, max: 97 },
        focus:
          "Maksimalkan sisa cadangan glikogen dan buka langkah secara bertahap hingga garis finish.",
      },
    ];
  } else {
    gelCount = 6;
    fuelingSchedule = [
      {
        timing: "T-15m",
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air mineral`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 50,
        tacticalNote: "Glukosa awal di start line.",
      },
      {
        timing: "KM 7 (~45m)",
        distanceKm: 7,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 100,
        tacticalNote: "Asupan intra-race pertama sebelum deplesi glikogen.",
      },
      {
        timing: "KM 14 (~90m)",
        distanceKm: 14,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml isotonik`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 150,
        tacticalNote: "Pertahankan level karbohidrat stabil.",
      },
      {
        timing: "KM 21 (~135m)",
        distanceKm: 21,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml isotonik`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 150,
        tacticalNote: "Setengah jarak tempuh, kunci cadangan glikogen.",
      },
      {
        timing: "KM 28 (~180m)",
        distanceKm: 28,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 150ml air`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 150,
        sodiumMg: 120,
        tacticalNote: "Cegah fenomena 'Hitting the Wall' di KM 30+.",
      },
      {
        timing: "KM 35 (~225m)",
        distanceKm: 35,
        action: `1 Sachet ${gelSpec.name} (${gelSpec.carbsGrams}g karbohidrat) + 120ml air`,
        carbsGrams: gelSpec.carbsGrams,
        fluidMl: 120,
        sodiumMg: 100,
        tacticalNote: "Dorongan energi terakhir untuk 7 km penutup.",
      },
    ];
    pacingStrategy = [
      {
        segment: "KM 1 - 5",
        title: "Conservative Aerobic Settle",
        paceRangeFormatted: formatPaceRange(targetPaceSec + 8, targetPaceSec + 18),
        powerWattsRange: buildPowerRange(cp, 83, 86),
        powerPercentageRange: { min: 83, max: 86 },
        focus: "Hemat glikogen semaksimal mungkin, biarkan pembakaran lemak bekerja dominan.",
      },
      {
        segment: "KM 6 - 32",
        title: "Marathon Rhythm Cruise",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 3, targetPaceSec + 6),
        powerWattsRange: buildPowerRange(cp, 86, 89),
        powerPercentageRange: { min: 86, max: 89 },
        focus: "Irama kerja maraton stabil. Disiplin hidrasi dan gel di setiap interval waktu.",
      },
      {
        segment: "KM 33 - 42.2",
        title: "Resilience & Form Retention",
        paceRangeFormatted: formatPaceRange(targetPaceSec - 10, targetPaceSec + 2),
        powerWattsRange: buildPowerRange(cp, 88, 92),
        powerPercentageRange: { min: 88, max: 92 },
        focus: "Pertahankan postur dan kadens tinggi saat kelelahan neuromuskular memuncak.",
      },
    ];
  }

  const totalCarbsPlannedGrams = gelCount * gelSpec.carbsGrams;
  const raceHours = predictedTimeMinutes / 60;
  const hourlyCarbsTargetGrams = Math.round((totalCarbsPlannedGrams / raceHours) * 10) / 10;

  // 4. Evaluasi Konteks Iklim Tropis
  let heatRisk: "LOW" | "MODERATE" | "HIGH" = "HIGH";
  if (temperatureCelsius < 22 && relativeHumidityPct < 70) {
    heatRisk = "LOW";
  } else if (temperatureCelsius <= 24) {
    heatRisk = "MODERATE";
  }

  const climateNotes: string[] = [
    `Suhu lingkungan ${temperatureCelsius}°C dengan kelembapan ${relativeHumidityPct}%: Tingkat stres termal tergolong ${heatRisk}.`,
    "Cardiac drift wajar terjadi akibat stres termal, bukan penurunan kapasitas aerobik; jadikan RPE (5–6/10) dan target daya Watt sebagai acuan utama (§4.2).",
    "Gunakan topi/visor, basahi tengkuk dan kepala di setiap water station untuk menjaga suhu inti tubuh (core body temperature).",
  ];

  return {
    raceName,
    raceDistanceKm,
    predictedTimeMinutes,
    predictedTimeFormatted: formatMinutesToTime(predictedTimeMinutes),
    hourlyCarbsTargetGrams,
    totalCarbsPlannedGrams,
    estimatedSweatRateMlPerHour,
    targetFluidIntakeMlPerHour,
    targetSodiumMgPerHour,
    gelBrand: gelSpec.name,
    gelCount,
    fuelingSchedule,
    pacingStrategy,
    climateContext: {
      temperatureCelsius,
      relativeHumidityPct,
      heatRisk,
      notes: climateNotes,
    },
  };
}
