/**
 * Critical Power (3/12 Test) Calculator & GAGAL v3 Level Classifier.
 *
 * Mengimplementasikan:
 * 1. Model 2-titik linear Work-Time dari tes 3 menit (180s) & 12 menit (720s).
 * 2. Prediksi target daya tes 12 menit dari 10s peak W/kg + 3' avg power (Split Testing).
 * 3. Audit validitas tes 0–90 hari dan klasifikasi level GAGAL v3 (Level 0–6)
 *    dengan isolasi skala daya Stryd/Coros vs Garmin wrist power.
 */

import { isValidCalendarDate } from "./date.js";

export type PowerSource = "stryd_coros" | "garmin" | "other";
export type GagalLevelNumber = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type FiberProfile = "fast_twitch" | "balanced" | "slow_twitch";

export interface Cp312Input {
  threeMinAvgWatts?: number;
  twelveMinAvgWatts?: number;
  tenSecPeakWatts?: number;
  weightKg?: number;
  powerSource?: PowerSource;
  thresholdPacePerKmSeconds?: number;
  weeklyHours?: number;
  weeklyKm?: number;
  currentCtl?: number;
  canRun30MinContinuous?: boolean;
  lastTestDate?: string;
  referenceDate?: string;
}

export interface WattBand {
  minWatts: number;
  maxWatts: number;
  pctRange: string;
}

export interface CpZonesResult {
  easyHeatPocket: WattBand;
  easyAerobic: WattBand;
  subThresholdCopeland: WattBand;
  subThresholdGagalV3: WattBand;
  thresholdPalladino: WattBand;
  primerThreeStep: {
    step1_60s: WattBand;
    step2_40s: WattBand;
    step3_20s: WattBand;
  };
}

export interface CpModelResult {
  criticalPowerWatts: number;
  wPrimeJoules: number;
  wPrimeKj: number;
  cpWkg?: number;
}

export interface SplitPredictionResult {
  tenSecWkg: number;
  fiberProfile: FiberProfile;
  estimatedCpRatioRange: { minPct: number; maxPct: number };
  estimatedCpRangeWatts: { min: number; max: number };
  target12MinWattsRange: { min: number; max: number };
}

export interface TestValidityResult {
  lastTestDate: string;
  referenceDate: string;
  daysSinceTest: number;
  status: "VALID" | "STALE_RETEST_REQUIRED";
}

export interface GagalLevelResult {
  recommendedLevel: GagalLevelNumber;
  category: string;
  basisLevel?: GagalLevelNumber;
  stepDownApplied: boolean;
  wkgUsedForLevel: boolean;
  fullMarathonAllowed: boolean;
  recommendedPlans: string[];
  warnings: string[];
}

export interface Cp312Result {
  cpModel?: CpModelResult;
  zones?: CpZonesResult;
  splitPrediction?: SplitPredictionResult;
  validity?: TestValidityResult;
  gagalLevel: GagalLevelResult;
}

interface LevelSpec {
  level: GagalLevelNumber;
  category: string;
  minWeeklyHours: number;
  minWeeklyKm: number;
  minCtl: number;
  plans: string[];
}

const MAX_VALID_TEST_AGE_DAYS = 90;
const MS_PER_DAY = 86_400_000;

const LEVEL_SPECS: Record<GagalLevelNumber, LevelSpec> = {
  0: {
    level: 0,
    category: "Belum Bugar / Pemula (Walk / Run-Walk)",
    minWeeklyHours: 0,
    minWeeklyKm: 0,
    minCtl: 0,
    plans: ["Run-Walk 30 menit (3–5x/minggu, akhir pekan 60 menit) hingga lulus 30m non-stop"],
  },
  1: {
    level: 1,
    category: "Novice / True Beginner",
    minWeeklyHours: 2.5,
    minWeeklyKm: 24,
    minCtl: 0,
    plans: [
      "Stryd Training Plan | Test | 'Lv 1' v3 (4 runs/wk)",
      "Stryd Training Plan | Build | 'Lv 1' v3 (4 runs/wk)",
      "Stryd Training Plan | 5k / 10k | 'Lv 1' v3 (4 runs/wk)",
    ],
  },
  2: {
    level: 2,
    category: "Developing / Consistent",
    minWeeklyHours: 4.0,
    minWeeklyKm: 40,
    minCtl: 35,
    plans: [
      "Stryd Training Plan | Build / 5k / 10k | 'Lv 2' v3 (4–5 runs/wk)",
      "Stryd Training Plan | HM | 'Lv 2' v3 (4–5 runs/wk)",
    ],
  },
  3: {
    level: 3,
    category: "Solid Club / Intermediate",
    minWeeklyHours: 5.5,
    minWeeklyKm: 60,
    minCtl: 50,
    plans: [
      "P^3 | NSA 'Lv 3' v3 | HM / Marathon (5–6 runs/wk)",
      "Stryd Training Plan | 5k / 10k / Build / HM | 'Lv 3' v3 (5–6 runs/wk)",
    ],
  },
  4: {
    level: 4,
    category: "Advanced / Sub-3 Candidate",
    minWeeklyHours: 7.0,
    minWeeklyKm: 80,
    minCtl: 65,
    plans: [
      "P^3 | NSA 'Lv 4' v3 | HM / Marathon (6 runs/wk)",
      "Stryd Training Plan | 5k / 10k / Build / HM / Marathon | 'Lv 4' v3 (6 runs/wk)",
    ],
  },
  5: {
    level: 5,
    category: "Sub-Elite / Podium Amateur",
    minWeeklyHours: 9.0,
    minWeeklyKm: 105,
    minCtl: 70,
    plans: ["Unified Multi-Tier Architecture v3 | Lv 5 (6 runs/wk)"],
  },
  6: {
    level: 6,
    category: "National / Semi-Pro / Elite",
    minWeeklyHours: 11.0,
    minWeeklyKm: 128,
    minCtl: 85,
    plans: ["Unified Multi-Tier Architecture v3 | Lv 6 (8 runs/wk w/ PM Doubles)"],
  },
};

function makeBand(cpWatts: number, minPct: number, maxPct: number): WattBand {
  return {
    minWatts: Math.round((cpWatts * minPct) / 100),
    maxWatts: Math.round((cpWatts * maxPct) / 100),
    pctRange: `${minPct}–${maxPct}%`,
  };
}

function buildCpZones(cpWatts: number): CpZonesResult {
  return {
    easyHeatPocket: makeBand(cpWatts, 70, 74),
    easyAerobic: makeBand(cpWatts, 70, 78),
    subThresholdCopeland: makeBand(cpWatts, 85, 95),
    subThresholdGagalV3: makeBand(cpWatts, 88, 94),
    thresholdPalladino: makeBand(cpWatts, 97, 103),
    primerThreeStep: {
      step1_60s: makeBand(cpWatts, 97, 103),
      step2_40s: makeBand(cpWatts, 101, 104),
      step3_20s: makeBand(cpWatts, 105, 108),
    },
  };
}

function assertPositiveFinite(value: number | undefined, fieldName: string): void {
  if (value !== undefined && (!Number.isFinite(value) || value <= 0)) {
    throw new RangeError(`${fieldName} harus berupa bilangan positif yang valid.`);
  }
}

function assertNonNegativeFinite(value: number | undefined, fieldName: string): void {
  if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
    throw new RangeError(`${fieldName} tidak boleh negatif atau NaN/Infinity.`);
  }
}

function solveTwoPointCp(
  threeMinAvgWatts: number,
  twelveMinAvgWatts: number,
  weightKg?: number,
): CpModelResult {
  assertPositiveFinite(threeMinAvgWatts, "threeMinAvgWatts");
  assertPositiveFinite(twelveMinAvgWatts, "twelveMinAvgWatts");
  assertPositiveFinite(weightKg, "weightKg");

  if (threeMinAvgWatts <= twelveMinAvgWatts) {
    throw new RangeError(
      "Daya rata-rata 3 menit harus lebih besar dari 12 menit agar model 2-titik CP/W' valid.",
    );
  }

  const rawCp = (4 * twelveMinAvgWatts - threeMinAvgWatts) / 3;
  if (rawCp <= 0) {
    throw new RangeError("Penurunan daya 3 menit ke 12 menit terlalu curam sehingga estimasi CP <= 0 W.");
  }

  const wPrimeJoules = Math.round(240 * (threeMinAvgWatts - twelveMinAvgWatts));
  const cpWkg =
    weightKg !== undefined ? Math.round((rawCp / weightKg) * 100) / 100 : undefined;

  return {
    criticalPowerWatts: Math.round(rawCp),
    wPrimeJoules,
    wPrimeKj: Math.round((wPrimeJoules / 1000) * 10) / 10,
    cpWkg,
  };
}

function predictTwelveMinTarget(
  threeMinAvgWatts: number,
  tenSecPeakWatts: number,
  weightKg: number,
): SplitPredictionResult {
  assertPositiveFinite(threeMinAvgWatts, "threeMinAvgWatts");
  assertPositiveFinite(tenSecPeakWatts, "tenSecPeakWatts");
  assertPositiveFinite(weightKg, "weightKg");

  const tenSecWkg = Math.round((tenSecPeakWatts / weightKg) * 100) / 100;
  let fiberProfile: FiberProfile = "balanced";
  let minPct = 81;
  let maxPct = 83;

  if (tenSecWkg > 8.0) {
    fiberProfile = "fast_twitch";
    minPct = 79;
    maxPct = 80;
  } else if (tenSecWkg < 7.0) {
    fiberProfile = "slow_twitch";
    minPct = 84;
    maxPct = 86;
  }

  const estCpMin = Math.round(threeMinAvgWatts * (minPct / 100));
  const estCpMax = Math.round(threeMinAvgWatts * (maxPct / 100));
  // P12 = CP + (P3 - CP) / 4 karena durasi 12 menit = 4x durasi 3 menit
  const target12Min = Math.round(estCpMin + (threeMinAvgWatts - estCpMin) / 4);
  const target12Max = Math.round(estCpMax + (threeMinAvgWatts - estCpMax) / 4);

  return {
    tenSecWkg,
    fiberProfile,
    estimatedCpRatioRange: { minPct, maxPct },
    estimatedCpRangeWatts: { min: estCpMin, max: estCpMax },
    target12MinWattsRange: { min: target12Min, max: target12Max },
  };
}

function parseUtcDayMs(dateStr: string): number {
  if (!isValidCalendarDate(dateStr)) {
    throw new RangeError(`Tanggal kalender tidak valid: "${dateStr}". Gunakan format YYYY-MM-DD.`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
}

function auditTestFreshness(lastTestDate: string, referenceDate: string): TestValidityResult {
  const daysSinceTest = Math.round(
    (parseUtcDayMs(referenceDate) - parseUtcDayMs(lastTestDate)) / MS_PER_DAY,
  );
  if (daysSinceTest < 0) {
    throw new RangeError("lastTestDate tidak boleh berada di masa depan terhadap referenceDate.");
  }

  return {
    lastTestDate,
    referenceDate,
    daysSinceTest,
    status: daysSinceTest <= MAX_VALID_TEST_AGE_DAYS ? "VALID" : "STALE_RETEST_REQUIRED",
  };
}

function levelFromThresholdPace(secondsPerKm: number): GagalLevelNumber {
  if (secondsPerKm > 370) return 1;
  if (secondsPerKm > 305) return 2;
  if (secondsPerKm > 260) return 3;
  if (secondsPerKm > 225) return 4;
  if (secondsPerKm > 210) return 5;
  return 6;
}

function levelFromStrydWkg(cpWkg: number): GagalLevelNumber {
  if (cpWkg < 2.9) return 1;
  if (cpWkg < 3.5) return 2;
  if (cpWkg < 4.2) return 3;
  if (cpWkg < 4.75) return 4;
  if (cpWkg < 5.0) return 5;
  return 6;
}

function classifyGagalLevel(
  input: Cp312Input,
  cpWkg: number | undefined,
  validity: TestValidityResult | undefined,
): GagalLevelResult {
  const warnings: string[] = [];
  const powerSource = input.powerSource ?? "other";

  if (input.canRun30MinContinuous === false) {
    const spec = LEVEL_SPECS[0];
    return {
      recommendedLevel: 0,
      category: spec.category,
      stepDownApplied: false,
      wkgUsedForLevel: false,
      fullMarathonAllowed: false,
      recommendedPlans: spec.plans,
      warnings,
    };
  }

  const paceLevel =
    input.thresholdPacePerKmSeconds !== undefined
      ? levelFromThresholdPace(input.thresholdPacePerKmSeconds)
      : undefined;

  const wkgUsedForLevel = cpWkg !== undefined && powerSource === "stryd_coros";
  const powerLevel = wkgUsedForLevel && cpWkg !== undefined ? levelFromStrydWkg(cpWkg) : undefined;

  if (cpWkg !== undefined && !wkgUsedForLevel) {
    warnings.push(
      powerSource === "garmin"
        ? "Isolasi Brand: W/kg Garmin wrist power tidak memakai skala Stryd/Coros, sehingga Level Plan ditentukan dari Threshold Pace & volume; konfirmasi CP secara berkala dengan tes 20' atau 5K TT."
        : "Isolasi Brand: Hanya powerSource 'stryd_coros' yang dicocokkan ke tabel W/kg GAGAL v3. Gunakan Threshold Pace & volume untuk menentukan Level Plan.",
    );
  }

  if (paceLevel === undefined && powerLevel === undefined) {
    warnings.push(
      "Klasifikasi memakai default konservatif Level 1 karena Threshold Pace maupun W/kg Stryd/Coros terkalibrasi belum tersedia.",
    );
  }

  if (validity?.status === "STALE_RETEST_REQUIRED") {
    warnings.push(
      `Data tes/lomba sudah berusia ${validity.daysSinceTest} hari (> 90 hari). Jadwalkan Split Test Week 3'/12' sebelum mengandalkan grafik fitness/CP.`,
    );
  }

  // Ambil batas paling konservatif bila kedua metrik tersedia
  let candidateLevel: GagalLevelNumber = 1;
  if (paceLevel !== undefined && powerLevel !== undefined) {
    candidateLevel = Math.min(paceLevel, powerLevel) as GagalLevelNumber;
  } else if (paceLevel !== undefined) {
    candidateLevel = paceLevel;
  } else if (powerLevel !== undefined) {
    candidateLevel = powerLevel;
  }

  // Step-Down Rule: periksa kecukupan volume/CTL agar tidak over-leveling
  let recommendedLevel: GagalLevelNumber = candidateLevel;
  while (recommendedLevel > 1) {
    const spec = LEVEL_SPECS[recommendedLevel];
    const hoursShort = input.weeklyHours !== undefined && input.weeklyHours < spec.minWeeklyHours;
    const kmShort = input.weeklyKm !== undefined && input.weeklyKm < spec.minWeeklyKm;
    const ctlShort = input.currentCtl !== undefined && input.currentCtl < spec.minCtl;
    if (!hoursShort && !kmShort && !ctlShort) break;
    recommendedLevel = (recommendedLevel - 1) as GagalLevelNumber;
  }

  const stepDownApplied = recommendedLevel < candidateLevel;
  if (stepDownApplied) {
    warnings.push(
      `Aturan Step-Down ("When in Doubt, Choose Lower Level"): turun dari indikasi Lv ${candidateLevel} ke Lv ${recommendedLevel} karena volume atau CTL belum memenuhi syarat aman level atas.`,
    );
  }

  const spec = LEVEL_SPECS[recommendedLevel];
  return {
    recommendedLevel,
    category: spec.category,
    basisLevel: candidateLevel,
    stepDownApplied,
    wkgUsedForLevel,
    fullMarathonAllowed: recommendedLevel >= 2,
    recommendedPlans: spec.plans,
    warnings,
  };
}

/**
 * Menghitung Critical Power dari tes 3/12, memprediksi target 12' untuk Split Testing,
 * mengaudit jendela validitas 90 hari, dan mengklasifikasikan Level GAGAL v3 (0–6).
 */
export function calculateCp312(input: Cp312Input): Cp312Result {
  assertPositiveFinite(input.threeMinAvgWatts, "threeMinAvgWatts");
  assertPositiveFinite(input.twelveMinAvgWatts, "twelveMinAvgWatts");
  assertPositiveFinite(input.tenSecPeakWatts, "tenSecPeakWatts");
  assertPositiveFinite(input.weightKg, "weightKg");
  assertPositiveFinite(input.thresholdPacePerKmSeconds, "thresholdPacePerKmSeconds");
  assertNonNegativeFinite(input.weeklyHours, "weeklyHours");
  assertNonNegativeFinite(input.weeklyKm, "weeklyKm");
  assertNonNegativeFinite(input.currentCtl, "currentCtl");

  if (input.twelveMinAvgWatts !== undefined && input.threeMinAvgWatts === undefined) {
    throw new RangeError("twelveMinAvgWatts harus dipasangkan dengan threeMinAvgWatts.");
  }
  if (
    input.tenSecPeakWatts !== undefined &&
    (input.threeMinAvgWatts === undefined || input.weightKg === undefined)
  ) {
    throw new RangeError("Prediksi Split Test membutuhkan threeMinAvgWatts, tenSecPeakWatts, dan weightKg.");
  }

  const hasTwoPoint =
    input.threeMinAvgWatts !== undefined && input.twelveMinAvgWatts !== undefined;
  const hasSplitPredict =
    input.threeMinAvgWatts !== undefined &&
    input.tenSecPeakWatts !== undefined &&
    input.weightKg !== undefined;
  const hasClassificationOnly =
    input.thresholdPacePerKmSeconds !== undefined || input.canRun30MinContinuous === false;

  if (!hasTwoPoint && !hasSplitPredict && !hasClassificationOnly) {
    throw new RangeError(
      "Berikan pasangan (threeMinAvgWatts & twelveMinAvgWatts), prediksi split (threeMinAvgWatts, tenSecPeakWatts & weightKg), atau thresholdPacePerKm.",
    );
  }

  let cpModel: CpModelResult | undefined;
  let zones: CpZonesResult | undefined;
  if (input.threeMinAvgWatts !== undefined && input.twelveMinAvgWatts !== undefined) {
    cpModel = solveTwoPointCp(input.threeMinAvgWatts, input.twelveMinAvgWatts, input.weightKg);
    zones = buildCpZones(cpModel.criticalPowerWatts);
  }

  let splitPrediction: SplitPredictionResult | undefined;
  if (hasSplitPredict) {
    splitPrediction = predictTwelveMinTarget(
      input.threeMinAvgWatts!,
      input.tenSecPeakWatts!,
      input.weightKg!,
    );
  }

  let validity: TestValidityResult | undefined;
  if (input.lastTestDate !== undefined) {
    const refDate = input.referenceDate ?? new Date().toISOString().slice(0, 10);
    validity = auditTestFreshness(input.lastTestDate, refDate);
  }

  const gagalLevel = classifyGagalLevel(input, cpModel?.cpWkg, validity);

  return {
    cpModel,
    zones,
    splitPrediction,
    validity,
    gagalLevel,
  };
}
