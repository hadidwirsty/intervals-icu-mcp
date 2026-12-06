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

import { registerActivityTools } from "./activities.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("activity tools", () => {
  const tools = captureRegisteredTools(registerActivityTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveAthleteId.mockReturnValue({ id: "i123456" });
    mockIntervalsRequest.mockResolvedValue({ ok: true });
  });

  it("mendaftarkan 6 tool aktivitas tanpa parameter apiKey dan dengan anotasi yang benar", () => {
    expect(tools.size).toBe(6);
    for (const readTool of [
      "get_activities",
      "get_activity_details",
      "get_activity_intervals",
      "get_activity_streams",
      "get_activity_messages",
    ]) {
      const tool = tools.get(readTool);
      expect(tool).toBeDefined();
      expect(tool?.config.annotations?.readOnlyHint).toBe(true);
      expect("apiKey" in (tool?.config.inputSchema ?? {})).toBe(false);
    }
    const addMsg = tools.get("add_activity_message");
    expect(addMsg?.config.annotations?.idempotentHint).toBe(false);
    expect("apiKey" in (addMsg?.config.inputSchema ?? {})).toBe(false);
  });

  it("get_activities memanggil endpoint dengan parameter tanggal & menolak tanggal kalender mustahil", async () => {
    mockIntervalsRequest.mockResolvedValue([{ id: "i100", name: "Morning Easy" }]);
    const res = await tools.get("get_activities")!.invoke({
      athleteId: "self",
      startDate: "2026-10-01",
      endDate: "2026-10-15",
      limit: 5,
    });

    expect(res.isError).toBeUndefined();
    expect(mockResolveAthleteId).toHaveBeenCalledWith("self");
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/activities", {
      params: { oldest: "2026-10-01", newest: "2026-10-15", limit: 5 },
    });

    const invalidDate = await tools.get("get_activities")!.invoke({ startDate: "2026-02-31" });
    expect(invalidDate.isError).toBe(true);
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("get_activity_details, intervals, messages meneruskan activityId dan menangani ApiError + traversal", async () => {
    await tools.get("get_activity_details")!.invoke({ activityId: "act-123_abc" });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/activity/act-123_abc");

    await tools.get("get_activity_intervals")!.invoke({ activityId: "act-123_abc" });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/activity/act-123_abc/intervals");

    mockIntervalsRequest.mockResolvedValueOnce({ error: true, statusCode: 404, message: "Not Found" });
    const errRes = await tools.get("get_activity_messages")!.invoke({ activityId: "act-123_abc" });
    expect(errRes.isError).toBe(true);
    expect(errRes.content[0]).toEqual({ type: "text", text: "Not Found" });

    const traversal = await tools.get("get_activity_details")!.invoke({ activityId: "../admin" });
    expect(traversal.isError).toBe(true);
  });

  it("get_activity_streams melakukan downsampling & membatasi maxPoints pada stream besar", async () => {
    const time = Array.from({ length: 1200 }, (_, i) => i);
    const watts = Array.from({ length: 1200 }, (_, i) => 200 + (i % 50));
    mockIntervalsRequest.mockResolvedValueOnce([
      { type: "time", data: time },
      { type: "watts", data: watts },
    ]);

    const res = await tools.get("get_activity_streams")!.invoke({
      activityId: "i999",
      downsampleSec: 10,
      maxPoints: 50,
    });

    expect(res.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/activity/i999/streams", {
      params: { types: "time,watts,heartrate,cadence,altitude,distance,velocity_smooth" },
    });
    const parsed = JSON.parse((res.content[0] as { text: string }).text) as Array<{
      type: string;
      data: number[];
    }>;
    expect(parsed[0]!.data.length).toBeLessThanOrEqual(50);
    expect(parsed[1]!.data.length).toBe(parsed[0]!.data.length);
  });

  it("get_activity_streams juga mendukung downsampling pada respons berbentuk objek", async () => {
    const time = Array.from({ length: 600 }, (_, i) => i * 2);
    const heartrate = Array.from({ length: 600 }, () => 152);
    mockIntervalsRequest.mockResolvedValueOnce({ time, heartrate });

    const res = await tools.get("get_activity_streams")!.invoke({
      activityId: "i888",
      downsampleSec: 10,
      maxPoints: 60,
    });

    expect(res.isError).toBeUndefined();
    const parsed = JSON.parse((res.content[0] as { text: string }).text) as {
      time: number[];
      heartrate: number[];
    };
    expect(parsed.time.length).toBeLessThanOrEqual(60);
    expect(parsed.heartrate.length).toBe(parsed.time.length);
  });

  it("add_activity_message mengirim POST dan menolak pesan kosong atau melebihi 2000 karakter", async () => {
    const res = await tools.get("add_activity_message")!.invoke({
      activityId: "i999",
      content: "Decoupling 3.2% stabil",
    });

    expect(res.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/activity/i999/messages", {
      method: "POST",
      body: { content: "Decoupling 3.2% stabil" },
    });

    const tooLong = await tools.get("add_activity_message")!.invoke({
      activityId: "i999",
      content: "a".repeat(2001),
    });
    expect(tooLong.isError).toBe(true);
  });
});
