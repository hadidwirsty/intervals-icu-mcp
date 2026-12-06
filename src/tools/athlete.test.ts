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

import { registerAthleteTools } from "./athlete.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("athlete tools", () => {
  const tools = captureRegisteredTools(registerAthleteTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveAthleteId.mockReturnValue({ id: "i123456" });
    mockIntervalsRequest.mockResolvedValue({
      id: "i123456",
      name: "Test Athlete",
      sportSettings: [
        { types: ["Run"], ftp: 291, lthr: 188 },
        { types: ["Ride"], ftp: 240, lthr: 175 },
      ],
    });
  });

  it("mendaftarkan get_athlete_profile dan get_training_zones tanpa apiKey serta readOnlyHint: true", () => {
    expect(tools.size).toBe(2);
    for (const tool of tools.values()) {
      expect(tool.config.annotations?.readOnlyHint).toBe(true);
      expect("apiKey" in (tool.config.inputSchema ?? {})).toBe(false);
    }
  });

  it("get_athlete_profile memanggil /athlete/{id} dan meneruskan error resolveAthleteId", async () => {
    const res = await tools.get("get_athlete_profile")!.invoke({ athleteId: "self" });
    expect(res.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456");

    mockResolveAthleteId.mockReturnValueOnce({ error: "athleteId tidak tersedia" });
    const missingId = await tools.get("get_athlete_profile")!.invoke({});
    expect(missingId.isError).toBe(true);
  });

  it("get_training_zones memfilter sportSettings saat parameter sport diberikan", async () => {
    const res = await tools.get("get_training_zones")!.invoke({ sport: "run" });
    expect(res.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456", {
      params: { sport: "run" },
    });

    const parsed = JSON.parse((res.content[0] as { text: string }).text) as {
      id: string;
      sport: string;
      sportSettings: Array<{ types: string[] }>;
    };
    expect(parsed.sport).toBe("run");
    expect(parsed.sportSettings).toHaveLength(1);
    expect(parsed.sportSettings[0]!.types).toEqual(["Run"]);
  });

  it("get_training_zones mengembalikan ApiError ketika API gagal", async () => {
    mockIntervalsRequest.mockResolvedValueOnce({ error: true, statusCode: 503, message: "503 Unavailable" });
    const errRes = await tools.get("get_training_zones")!.invoke({});
    expect(errRes.isError).toBe(true);
    expect(errRes.content[0]).toEqual({ type: "text", text: "503 Unavailable" });
  });
});
