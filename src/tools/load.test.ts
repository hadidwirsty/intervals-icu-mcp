import { describe, expect, it } from "vitest";

import { registerLoadTools } from "./load.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("load tools", () => {
  const tools = captureRegisteredTools(registerLoadTools);

  it("mendaftarkan 2 tool load dengan readOnlyHint: true", () => {
    expect(tools.size).toBe(2);
    expect(tools.get("analyze_training_load")?.config.annotations?.readOnlyHint).toBe(true);
    expect(tools.get("calculate_weekly_budget")?.config.annotations?.readOnlyHint).toBe(true);
  });

  it("analyze_training_load mengeksekusi handler nyata dan menolak input tidak valid", async () => {
    const tool = tools.get("analyze_training_load")!;
    const okRes = await tool.invoke({ ctl: 45, atl: 50, rampRate: 1.8 });
    expect(okRes.isError).toBeUndefined();
    const parsed = JSON.parse((okRes.content[0] as { text: string }).text) as {
      acwrCategory: string;
      tsb: number;
    };
    expect(parsed.acwrCategory).toBe("Sweet Spot");
    expect(parsed.tsb).toBe(-5);

    const badCtl = await tool.invoke({ ctl: 0, atl: 20 });
    expect(badCtl.isError).toBe(true);
  });

  it("calculate_weekly_budget mendukung mode duration dan mode distance", async () => {
    const tool = tools.get("calculate_weekly_budget")!;

    const durationRes = await tool.invoke({ targetHours: 6.0, qualitySessionsCount: 3 });
    expect(durationRes.isError).toBeUndefined();
    const durParsed = JSON.parse((durationRes.content[0] as { text: string }).text) as {
      totalMinutes: number;
      guardrails: { status: string };
    };
    expect(durParsed.totalMinutes).toBe(360);
    expect(durParsed.guardrails.status).toBe("SAFE");

    const distRes = await tool.invoke({ mode: "distance", avgDailyLoad: 6 });
    expect(distRes.isError).toBeUndefined();
    const distParsed = JSON.parse((distRes.content[0] as { text: string }).text) as {
      totalWeeklyBudgetKm: number;
      unit: string;
    };
    expect(distParsed.totalWeeklyBudgetKm).toBe(44.1);
    expect(distParsed.unit).toBe("km");
  });
});
