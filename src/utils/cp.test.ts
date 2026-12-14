// src/utils/cp.test.ts
import { describe, expect, it } from "vitest";

import { calculateCp312 } from "./cp.js";

describe("calculateCp312", () => {
  it("menghitung CP, W', W/kg, dan zona GAGAL v3 dari tes 3 menit dan 12 menit", () => {
    const result = calculateCp312({
      threeMinAvgWatts: 360,
      twelveMinAvgWatts: 300,
      weightKg: 75,
      powerSource: "stryd_coros",
      thresholdPacePerKmSeconds: 340, // 5:40/km
      weeklyHours: 4.5,
      weeklyKm: 42,
      currentCtl: 40,
      lastTestDate: "2026-12-01",
      referenceDate: "2026-12-14",
    });

    // CP = (4*300 - 360) / 3 = 280 W; W' = 240*(360-300) = 14400 J (14.4 kJ)
    expect(result.cpModel).toBeDefined();
    expect(result.cpModel!.criticalPowerWatts).toBe(280);
    expect(result.cpModel!.wPrimeJoules).toBe(14400);
    expect(result.cpModel!.wPrimeKj).toBe(14.4);
    expect(result.cpModel!.cpWkg).toBe(3.73);

    expect(result.zones!.easyHeatPocket.minWatts).toBe(196);
    expect(result.zones!.easyHeatPocket.maxWatts).toBe(207);
    expect(result.zones!.subThresholdCopeland.minWatts).toBe(238);
    expect(result.zones!.subThresholdCopeland.maxWatts).toBe(266);
    expect(result.zones!.primerThreeStep.step3_20s.maxWatts).toBe(302);

    expect(result.validity!.status).toBe("VALID");
    expect(result.validity!.daysSinceTest).toBe(13);
    expect(result.gagalLevel.recommendedLevel).toBe(2);
    expect(result.gagalLevel.fullMarathonAllowed).toBe(true);
  });

  it("memprediksi target daya tes 12 menit dari 10s peak dan 3' avg power termasuk batas 7.0 dan 8.0 W/kg", () => {
    const fastTwitch = calculateCp312({
      threeMinAvgWatts: 400,
      tenSecPeakWatts: 680, // 8.5 W/kg (> 8.0)
      weightKg: 80,
      powerSource: "garmin",
    });

    expect(fastTwitch.splitPrediction).toBeDefined();
    expect(fastTwitch.splitPrediction!.fiberProfile).toBe("fast_twitch");
    expect(fastTwitch.splitPrediction!.estimatedCpRangeWatts).toEqual({ min: 316, max: 320 });
    expect(fastTwitch.splitPrediction!.target12MinWattsRange).toEqual({ min: 337, max: 340 });
    expect(fastTwitch.gagalLevel.warnings.some((w) => w.includes("default konservatif Level 1"))).toBe(true);

    for (const [watts, expectedWkg] of [
      [560, 7.0],
      [640, 8.0],
    ] as const) {
      const balanced = calculateCp312({
        threeMinAvgWatts: 300,
        tenSecPeakWatts: watts,
        weightKg: 80,
      });
      expect(balanced.splitPrediction!.tenSecWkg).toBe(expectedWkg);
      expect(balanced.splitPrediction!.fiberProfile).toBe("balanced");
      expect(balanced.splitPrediction!.estimatedCpRangeWatts).toEqual({ min: 243, max: 249 });
    }

    const slowTwitch = calculateCp312({
      threeMinAvgWatts: 300,
      tenSecPeakWatts: 480, // 6.0 W/kg (< 7.0)
      weightKg: 80,
      powerSource: "stryd_coros",
    });
    expect(slowTwitch.splitPrediction!.fiberProfile).toBe("slow_twitch");
    expect(slowTwitch.splitPrediction!.target12MinWattsRange).toEqual({ min: 264, max: 269 });
  });

  it("mengisolasi Garmin/other W/kg dari tabel Stryd/Coros dan menerapkan Step-Down Rule", () => {
    const garminResult = calculateCp312({
      threeMinAvgWatts: 360,
      twelveMinAvgWatts: 320,
      weightKg: 80, // raw CP 307 W (3.83 W/kg -> tidak boleh mengangkat level!)
      powerSource: "garmin",
      thresholdPacePerKmSeconds: 370, // 6:10/km (batas Lv 2)
      weeklyHours: 3.5,
      weeklyKm: 25,
      currentCtl: 33,
      lastTestDate: "2026-08-25",
      referenceDate: "2026-12-14",
    });

    expect(garminResult.validity!.status).toBe("STALE_RETEST_REQUIRED");
    expect(garminResult.validity!.daysSinceTest).toBe(111);
    expect(garminResult.gagalLevel.wkgUsedForLevel).toBe(false);
    expect(garminResult.gagalLevel.recommendedLevel).toBe(1);
    expect(garminResult.gagalLevel.stepDownApplied).toBe(true);
    expect(garminResult.gagalLevel.fullMarathonAllowed).toBe(false);
    expect(garminResult.gagalLevel.warnings.some((w) => w.includes("Garmin"))).toBe(true);

    const otherResult = calculateCp312({
      threeMinAvgWatts: 360,
      twelveMinAvgWatts: 300,
      weightKg: 70,
      powerSource: "other",
      thresholdPacePerKmSeconds: 290, // 4:50/km -> Lv 3
      weeklyHours: 6.0,
      weeklyKm: 62,
      currentCtl: 52,
    });
    expect(otherResult.gagalLevel.wkgUsedForLevel).toBe(false);
    expect(otherResult.gagalLevel.recommendedLevel).toBe(3);
  });

  it("menguji batas tepat 90 vs 91 hari serta konflik paceLevel vs powerLevel stryd_coros", () => {
    const day90 = calculateCp312({
      threeMinAvgWatts: 360,
      twelveMinAvgWatts: 300,
      weightKg: 75, // 3.73 W/kg -> Lv 3
      powerSource: "stryd_coros",
      thresholdPacePerKmSeconds: 340, // 5:40/km -> Lv 2 (ambil min -> Lv 2)
      weeklyHours: 6.0,
      weeklyKm: 60,
      currentCtl: 55,
      lastTestDate: "2026-09-15",
      referenceDate: "2026-12-14",
    });
    expect(day90.validity!.daysSinceTest).toBe(90);
    expect(day90.validity!.status).toBe("VALID");
    expect(day90.gagalLevel.recommendedLevel).toBe(2);

    const day91 = calculateCp312({
      thresholdPacePerKmSeconds: 380,
      lastTestDate: "2026-09-14",
      referenceDate: "2026-12-14",
    });
    expect(day91.validity!.daysSinceTest).toBe(91);
    expect(day91.validity!.status).toBe("STALE_RETEST_REQUIRED");
  });

  it("mengklasifikasikan Level 0 jika pelari belum sanggup lari 30 menit non-stop", () => {
    const result = calculateCp312({
      canRun30MinContinuous: false,
      thresholdPacePerKmSeconds: 460,
      weeklyHours: 2.0,
    });

    expect(result.gagalLevel.recommendedLevel).toBe(0);
    expect(result.gagalLevel.fullMarathonAllowed).toBe(false);
  });

  it("menolak input NaN, Infinity, negatif/nol, pasangan parsial, atau tanggal terbalik", () => {
    for (const invalidInput of [
      {},
      { threeMinAvgWatts: 300, twelveMinAvgWatts: 310 },
      { threeMinAvgWatts: 400, twelveMinAvgWatts: 100 },
      { threeMinAvgWatts: Number.NaN, twelveMinAvgWatts: 300 },
      { threeMinAvgWatts: Number.POSITIVE_INFINITY, twelveMinAvgWatts: 300 },
      { threeMinAvgWatts: 360, twelveMinAvgWatts: 300, weightKg: 0 },
      { thresholdPacePerKmSeconds: 0 },
      { thresholdPacePerKmSeconds: 340, weeklyHours: -1 },
      { twelveMinAvgWatts: 300, thresholdPacePerKmSeconds: 340 },
      { threeMinAvgWatts: 360, tenSecPeakWatts: 500 },
      { threeMinAvgWatts: 350, lastTestDate: "2026-12-20", referenceDate: "2026-12-14" },
    ]) {
      expect(() => calculateCp312(invalidInput)).toThrow(RangeError);
    }
  });
});
