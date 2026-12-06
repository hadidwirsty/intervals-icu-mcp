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

import { registerGearTools } from "./gear.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("gear tools", () => {
  const tools = captureRegisteredTools(registerGearTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockConfig.apiKey = "test-key";
    mockResolveAthleteId.mockImplementation((id?: string) => ({ id: id ?? "i123456" }));
    mockIntervalsRequest.mockResolvedValue([{ id: "g1", name: "ASICS Novablast 5", distance: 723_900 }]);
  });

  it("menyimpan hasil ke cache pada miss lalu menggunakan cache pada pemanggilan kedua", async () => {
    const getGear = tools.get("get_gear_list")!;
    expect(getGear.config.annotations?.readOnlyHint).toBe(true);
    expect("apiKey" in (getGear.config.inputSchema ?? {})).toBe(false);

    const first = await getGear.invoke({ athleteId: "i10001" });
    expect(first.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i10001/gear");

    const second = await getGear.invoke({ athleteId: "i10001" });
    expect(second.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("fail-closed sebelum membaca cache ketika config.apiKey kosong", async () => {
    const getGear = tools.get("get_gear_list")!;

    await getGear.invoke({ athleteId: "i10002" });
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);

    mockConfig.apiKey = "";
    const unauth = await getGear.invoke({ athleteId: "i10002" });
    expect(unauth.isError).toBe(true);
    expect((unauth.content[0] as { text: string }).text).toContain("INTERVALS_API_KEY");
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("tidak meng-cache ApiError dan mengembalikan errorResult", async () => {
    const getGear = tools.get("get_gear_list")!;
    mockIntervalsRequest.mockResolvedValueOnce({ error: true, statusCode: 500, message: "500 Error" });

    const errRes = await getGear.invoke({ athleteId: "i10003" });
    expect(errRes.isError).toBe(true);

    mockIntervalsRequest.mockResolvedValueOnce([{ id: "g2", name: "Azura" }]);
    const retryRes = await getGear.invoke({ athleteId: "i10003" });
    expect(retryRes.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(2);
  });
});
