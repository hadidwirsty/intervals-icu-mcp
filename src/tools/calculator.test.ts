// src/tools/calculator.test.ts
import { describe, expect, it } from "vitest";

import { parseRaceTime, registerCalculatorTools } from "./calculator.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("parseRaceTime", () => {
  it("parses MM:SS format", () => {
    expect(parseRaceTime("45:00")).toBe(2700);
  });

  it("parses HH:MM:SS format", () => {
    expect(parseRaceTime("1:30:00")).toBe(5400);
  });

  it("parses 20:30", () => {
    expect(parseRaceTime("20:30")).toBe(1230);
  });

  it("throws on invalid format", () => {
    expect(() => parseRaceTime("invalid")).toThrow();
  });

  it("throws on empty string", () => {
    expect(() => parseRaceTime("")).toThrow();
  });

  it("menolak waktu negatif, detik/menit >= 60, trailing whitespace, atau total 0 detik", () => {
    for (const invalid of ["-5:00", "45:90", "1:60:00", "00:00", "0:00:00", "10: ", " 10:00"]) {
      expect(() => parseRaceTime(invalid)).toThrow();
    }
  });
});

describe("registerCalculatorTools", () => {
  const tools = captureRegisteredTools(registerCalculatorTools);

  it("mendaftarkan 4 calculator tools dengan readOnlyHint: true", () => {
    expect(tools.size).toBe(4);
    for (const tool of tools.values()) {
      expect(tool.config.annotations?.readOnlyHint).toBe(true);
    }
  });

  it("mengeksekusi calculate_vdot, calculate_pace_zones, calculate_nsa_matrix, dan calculate_cp_3_12", async () => {
    const vdotRes = await tools.get("calculate_vdot")!.invoke({ raceTime: "45:00", distanceKm: 10 });
    expect(vdotRes.isError).toBeUndefined();
    const vdotParsed = JSON.parse((vdotRes.content[0] as { text: string }).text) as { vdot: number };
    expect(vdotParsed.vdot).toBeGreaterThanOrEqual(43);

    const missingDist = await tools.get("calculate_vdot")!.invoke({ raceTime: "45:00" });
    expect(missingDist.isError).toBe(true);

    const zonesRes = await tools.get("calculate_pace_zones")!.invoke({ thresholdPacePerKm: "4:30" });
    expect(zonesRes.isError).toBeUndefined();
    const zonesParsed = JSON.parse((zonesRes.content[0] as { text: string }).text) as { vdot: number };
    expect(zonesParsed.vdot).toBeGreaterThanOrEqual(46.4);
    expect(zonesParsed.vdot).toBeLessThanOrEqual(46.8);

    const matrixRes = await tools.get("calculate_nsa_matrix")!.invoke({
      vdot: 45,
      criticalPowerWatts: 291,
    });
    expect(matrixRes.isError).toBeUndefined();
    const matrixParsed = JSON.parse((matrixRes.content[0] as { text: string }).text) as {
      intervals: unknown[];
    };
    expect(matrixParsed.intervals).toHaveLength(6);

    const overlyLong = await tools.get("calculate_vdot")!.invoke({
      raceTime: "4".repeat(40),
      distanceKm: 10,
    });
    expect(overlyLong.isError).toBe(true);

    const cpRes = await tools.get("calculate_cp_3_12")!.invoke({
      threeMinAvgWatts: 360,
      twelveMinAvgWatts: 300,
      weightKg: 75,
      powerSource: "stryd_coros",
      thresholdPacePerKm: "5:40",
      weeklyHours: 4.5,
      weeklyKm: 42,
      currentCtl: 40,
      lastTestDate: "2026-12-01",
      referenceDate: "2026-12-14",
    });
    expect(cpRes.isError).toBeUndefined();
    const cpParsed = JSON.parse((cpRes.content[0] as { text: string }).text) as {
      cpModel: { criticalPowerWatts: number; wPrimeKj: number };
      gagalLevel: { recommendedLevel: number };
    };
    expect(cpParsed.cpModel.criticalPowerWatts).toBe(280);
    expect(cpParsed.cpModel.wPrimeKj).toBe(14.4);
    expect(cpParsed.gagalLevel.recommendedLevel).toBe(2);

    const splitRes = await tools.get("calculate_cp_3_12")!.invoke({
      threeMinAvgWatts: 400,
      tenSecPeakWatts: 680,
      weightKg: 80,
      powerSource: "garmin",
    });
    expect(splitRes.isError).toBeUndefined();
    const splitParsed = JSON.parse((splitRes.content[0] as { text: string }).text) as {
      splitPrediction: { fiberProfile: string; target12MinWattsRange: { min: number; max: number } };
    };
    expect(splitParsed.splitPrediction.fiberProfile).toBe("fast_twitch");
    expect(splitParsed.splitPrediction.target12MinWattsRange).toEqual({ min: 337, max: 340 });

    const lv0Res = await tools.get("calculate_cp_3_12")!.invoke({
      canRun30MinContinuous: false,
    });
    expect(lv0Res.isError).toBeUndefined();
    const lv0Parsed = JSON.parse((lv0Res.content[0] as { text: string }).text) as {
      gagalLevel: { recommendedLevel: number; fullMarathonAllowed: boolean };
    };
    expect(lv0Parsed.gagalLevel.recommendedLevel).toBe(0);
    expect(lv0Parsed.gagalLevel.fullMarathonAllowed).toBe(false);

    for (const invalidPayload of [
      {},
      { threeMinAvgWatts: 360, twelveMinAvgWatts: 300, thresholdPacePerKm: "0:00" },
      { threeMinAvgWatts: 360, twelveMinAvgWatts: 300, thresholdPacePerKm: "invalid" },
      { threeMinAvgWatts: 360, twelveMinAvgWatts: 300, lastTestDate: "2026-02-30" },
    ]) {
      const invalidCp = await tools.get("calculate_cp_3_12")!.invoke(invalidPayload);
      expect(invalidCp.isError).toBe(true);
    }
  });
});
