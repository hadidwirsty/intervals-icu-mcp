import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockConfig, mockIntervalsRequest, mockResolveAthleteId } = vi.hoisted(() => ({
  mockConfig: { apiKey: "test-key", athleteId: "i123456", baseUrl: "https://intervals.icu/api/v1" },
  mockIntervalsRequest: vi.fn(),
  mockResolveAthleteId: vi.fn(),
}));

vi.mock("../config.js", () => ({
  config: mockConfig,
}));

vi.mock("../client.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../client.js")>();
  return {
    ...actual,
    intervalsRequest: mockIntervalsRequest,
    resolveAthleteId: mockResolveAthleteId,
  };
});

import { registerPowerCurveTools } from "./powerCurves.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("power curve tools", () => {
  const tools = captureRegisteredTools(registerPowerCurveTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockConfig.apiKey = "test-key";
    mockResolveAthleteId.mockImplementation((id?: string) => ({ id: id ?? "i123456" }));
    mockIntervalsRequest.mockResolvedValue({ list: [{ id: "s0", watts: [450, 320] }] });
  });

  it("mendukung custom date range r.{start}.{end}, filter durations, dan cache hit", async () => {
    const tool = tools.get("get_athlete_power_curves")!;
    expect(tool.config.annotations?.readOnlyHint).toBe(true);
    expect("apiKey" in (tool.config.inputSchema ?? {})).toBe(false);

    const first = await tool.invoke({
      athleteId: "i20001",
      activityType: "Run",
      startDate: "2026-01-01",
      endDate: "2026-06-30",
      durations: [60, 300, 1200],
    });

    expect(first.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i20001/power-curves", {
      params: {
        curves: ["s0", "s1", "r.2026-01-01.2026-06-30"],
        type: "Run",
        includeRanks: false,
      },
    });

    const parsed = JSON.parse((first.content[0] as { text: string }).text) as {
      requestedDurations: number[];
    };
    expect(parsed.requestedDurations).toEqual([60, 300, 1200]);

    const second = await tool.invoke({
      athleteId: "i20001",
      activityType: "Run",
      startDate: "2026-01-01",
      endDate: "2026-06-30",
      durations: [60, 300, 1200],
    });
    expect(second.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("fail-closed sebelum membaca cache saat config.apiKey kosong", async () => {
    const tool = tools.get("get_athlete_power_curves")!;
    await tool.invoke({ athleteId: "i20002" });
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);

    mockConfig.apiKey = "";
    const unauth = await tool.invoke({ athleteId: "i20002" });
    expect(unauth.isError).toBe(true);
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("menolak pasangan tanggal parsial, tanggal mustahil, dan kondisi tanpa curve terpilih", async () => {
    const tool = tools.get("get_athlete_power_curves")!;

    const partial = await tool.invoke({ startDate: "2026-01-01" });
    expect(partial.isError).toBe(true);

    const badDate = await tool.invoke({ startDate: "2026-02-31", endDate: "2026-03-05" });
    expect(badDate.isError).toBe(true);

    const noCurves = await tool.invoke({ thisSeason: false, lastSeason: false });
    expect(noCurves.isError).toBe(true);
    expect(mockIntervalsRequest).not.toHaveBeenCalled();
  });
});
