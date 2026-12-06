// src/tools/calculator.test.ts
import { describe, expect, it } from "vitest";
import { parseRaceTime } from "./calculator.js";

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

import { registerCalculatorTools } from "./calculator.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("registerCalculatorTools", () => {
  const tools = captureRegisteredTools(registerCalculatorTools);

  it("mendaftarkan 3 calculator tools dengan readOnlyHint: true", () => {
    expect(tools.size).toBe(3);
    for (const tool of tools.values()) {
      expect(tool.config.annotations?.readOnlyHint).toBe(true);
    }
  });

  it("mengeksekusi calculate_vdot, calculate_pace_zones (thresholdPacePerKm 4:30), dan calculate_nsa_matrix secara nyata", async () => {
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
  });
});
