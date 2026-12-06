import { describe, expect, it } from "vitest";

import { registerIntelligenceTools } from "./intelligence.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("intelligence tools", () => {
  const tools = captureRegisteredTools(registerIntelligenceTools);

  it("mendaftarkan seluruh 9 tool intelligence via registerTool dengan readOnlyHint: true", () => {
    expect(tools.size).toBe(9);
    for (const tool of tools.values()) {
      expect(tool.config.annotations?.readOnlyHint).toBe(true);
    }
  });

  it("predict_race_time menghitung prediksi dan menolak VDOT di luar rentang 20-90", async () => {
    const tool = tools.get("predict_race_time")!;
    const okRes = await tool.invoke({ vdot: 45, targetDistanceKm: 10, ctl: 50, tsb: 5 });
    expect(okRes.isError).toBeUndefined();
    const parsed = JSON.parse((okRes.content[0] as { text: string }).text) as {
      predictedTimeSeconds: number;
    };
    expect(parsed.predictedTimeSeconds).toBeGreaterThan(2400);

    const invalid = await tool.invoke({ vdot: 15, targetDistanceKm: 10 });
    expect(invalid.isError).toBe(true);
  });

  it("calculate_taper_plan mendukung A/B/C taper dan menolak tanggal kalender invalid", async () => {
    const tool = tools.get("calculate_taper_plan")!;
    const okRes = await tool.invoke({
      raceDate: "2026-10-18",
      currentCtl: 55,
      currentTsb: -10,
      taperWeeks: 2,
      racePriority: "A",
    });
    expect(okRes.isError).toBeUndefined();

    const badDate = await tool.invoke({
      raceDate: "2026-02-31",
      currentCtl: 55,
      currentTsb: -10,
    });
    expect(badDate.isError).toBe(true);
  });

  it("analyze_cardiac_drift mengembalikan isError via try/catch saat stream terlalu pendek", async () => {
    const tool = tools.get("analyze_cardiac_drift")!;
    const okRes = await tool.invoke({
      heartrateStream: Array(20).fill(150),
      powerOrSpeedStream: Array(20).fill(260),
    });
    expect(okRes.isError).toBeUndefined();

    const shortErr = await tool.invoke({
      heartrateStream: [150, 151],
      powerOrSpeedStream: [250, 251],
    });
    expect(shortErr.isError).toBe(true);
  });

  it("calculate_readiness_score dan calculate_rhr_baseline mengembalikan skor & errorResult saat history kosong", async () => {
    const readiness = await tools.get("calculate_readiness_score")!.invoke({
      tsb: 10,
      acwr: 1.0,
      sleepScore: 85,
      hrv: 60,
    });
    expect(readiness.isError).toBeUndefined();
    expect(JSON.parse((readiness.content[0] as { text: string }).text).status).toBe("GREEN");

    const rhrOk = await tools.get("calculate_rhr_baseline")!.invoke({
      rhrHistory: [48, 49, 47, 48, 50, 48, 49],
      currentRhr: 49,
    });
    expect(rhrOk.isError).toBeUndefined();

    const rhrEmpty = await tools.get("calculate_rhr_baseline")!.invoke({ rhrHistory: [] });
    expect(rhrEmpty.isError).toBe(true);
  });

  it("calculate_race_fueling, diagnose_aerobic_base, calculate_hadd_zones, dan estimate_aerobic_threshold berjalan benar", async () => {
    const fueling = await tools.get("calculate_race_fueling")!.invoke({
      raceDistanceKm: 21.0975,
      athleteWeightKg: 81,
      criticalPowerWatts: 295,
    });
    expect(fueling.isError).toBeUndefined();
    expect(JSON.parse((fueling.content[0] as { text: string }).text).gelCount).toBe(4);

    const baseOk = await tools.get("diagnose_aerobic_base")!.invoke({
      shorterDistanceKm: 5,
      shorterTimeSeconds: 1200,
      longerDistanceKm: 10,
      longerTimeSeconds: 2500,
    });
    expect(baseOk.isError).toBeUndefined();

    const baseErr = await tools.get("diagnose_aerobic_base")!.invoke({
      shorterDistanceKm: 10,
      shorterTimeSeconds: 2500,
      longerDistanceKm: 5,
      longerTimeSeconds: 1200,
    });
    expect(baseErr.isError).toBe(true);

    const hadd = await tools.get("calculate_hadd_zones")!.invoke({ hrMax: 206, restingHr: 49 });
    expect(hadd.isError).toBeUndefined();

    const aet = await tools.get("estimate_aerobic_threshold")!.invoke({ hrMax: 206, lthr: 188 });
    expect(aet.isError).toBeUndefined();
  });
});
