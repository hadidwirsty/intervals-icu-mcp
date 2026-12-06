import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockIntervalsRequest, mockResolveAthleteId } = vi.hoisted(() => ({
  mockIntervalsRequest: vi.fn(),
  mockResolveAthleteId: vi.fn(),
}));

vi.mock("../client.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../client.js")>();
  return {
    ...actual,
    intervalsRequest: mockIntervalsRequest,
    resolveAthleteId: mockResolveAthleteId,
  };
});

import { captureRegisteredTools } from "./test-harness.js";
import { registerWellnessTools } from "./wellness.js";

describe("wellness tools", () => {
  const tools = captureRegisteredTools(registerWellnessTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveAthleteId.mockReturnValue({ id: "i555755" });
    mockIntervalsRequest.mockResolvedValue([{ id: "2026-12-05", ctl: 42, atl: 39 }]);
  });

  it("mendaftarkan 2 tool wellness read-only tanpa apiKey", () => {
    expect(tools.size).toBe(2);
    for (const tool of tools.values()) {
      expect(tool.config.annotations?.readOnlyHint).toBe(true);
      expect("apiKey" in (tool.config.inputSchema ?? {})).toBe(false);
    }
  });

  it("get_wellness_data memanggil /athlete/{id}/wellness dan menolak tanggal tidak valid", async () => {
    const tool = tools.get("get_wellness_data")!;
    const res = await tool.invoke({
      athleteId: "0",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });

    expect(res.isError).toBeUndefined();
    expect(mockResolveAthleteId).toHaveBeenCalledWith("0");
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/wellness", {
      params: { oldest: "2026-11-01", newest: "2026-11-30" },
    });

    const badDate = await tool.invoke({ startDate: "2026-02-31" });
    expect(badDate.isError).toBe(true);
  });

  it("get_fitness_chart mengirim default cols dan meneruskan ApiError", async () => {
    const tool = tools.get("get_fitness_chart")!;
    const okRes = await tool.invoke({
      startDate: "2026-09-01",
      endDate: "2026-11-30",
    });
    expect(okRes.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/wellness", {
      params: {
        oldest: "2026-09-01",
        newest: "2026-11-30",
        cols: "ctl,atl,tsb,rampRate,eftp",
      },
    });

    mockIntervalsRequest.mockResolvedValueOnce({ error: true, statusCode: 401, message: "401 Unauthorized" });
    const errRes = await tool.invoke({});
    expect(errRes.isError).toBe(true);
    expect(errRes.content[0]).toEqual({ type: "text", text: "401 Unauthorized" });
  });
});
