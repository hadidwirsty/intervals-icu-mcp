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

import { registerEventTools } from "./events.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("event & calendar tools", () => {
  const tools = captureRegisteredTools(registerEventTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveAthleteId.mockReturnValue({ id: "i123456" });
    mockIntervalsRequest.mockResolvedValue({ id: "evt-1", category: "WORKOUT" });
  });

  it("mendaftarkan 9 tool event tanpa apiKey dan memberi destructiveHint pada delete_event", () => {
    expect(tools.size).toBe(9);
    for (const tool of tools.values()) {
      expect("apiKey" in (tool.config.inputSchema ?? {})).toBe(false);
    }
    expect(tools.get("delete_event")?.config.annotations?.destructiveHint).toBe(true);
    expect(tools.get("get_events")?.config.annotations?.readOnlyHint).toBe(true);
    expect(tools.get("generate_weekly_plan")?.config.annotations?.readOnlyHint).toBe(true);
  });

  it("get_events, get_event_by_id, dan delete_event memanggil endpoint dengan aman", async () => {
    await tools.get("get_events")!.invoke({ startDate: "2026-10-01", endDate: "2026-10-31" });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events", {
      params: { oldest: "2026-10-01", newest: "2026-10-31" },
    });

    await tools.get("get_event_by_id")!.invoke({ eventId: "evt_99" });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events/evt_99");

    await tools.get("delete_event")!.invoke({ eventId: "evt_99" });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events/evt_99", {
      method: "DELETE",
    });

    const badEvent = await tools.get("get_event_by_id")!.invoke({ eventId: "../secret" });
    expect(badEvent.isError).toBe(true);
  });

  it("add_or_update_planned_workout mendukung POST & PUT serta memvalidasi kategori dan startTime", async () => {
    await tools.get("add_or_update_planned_workout")!.invoke({
      name: "Sub-T 10x3m",
      workoutType: "Run",
      category: "WORKOUT",
      startDate: "2026-10-05",
      startTime: "05:30",
      movingTime: 3300,
    });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events", {
      method: "POST",
      body: {
        category: "WORKOUT",
        name: "Sub-T 10x3m",
        type: "Run",
        start_date_local: "2026-10-05T05:30:00",
        moving_time: 3300,
      },
    });

    await tools.get("add_or_update_planned_workout")!.invoke({
      name: "Race A",
      workoutType: "Run",
      category: "RACE_A",
      eventId: "evt-1",
      startDate: "2026-10-18",
    });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events/evt-1", {
      method: "PUT",
      body: {
        category: "RACE_A",
        name: "Race A",
        type: "Run",
        start_date_local: "2026-10-18T00:00:00",
      },
    });

    const badTime = await tools.get("add_or_update_planned_workout")!.invoke({
      name: "Invalid",
      workoutType: "Run",
      startTime: "25:99",
    });
    expect(badTime.isError).toBe(true);
  });

  it("add_or_update_note, get_workout_library, dan get_workout_by_id berjalan benar", async () => {
    await tools.get("add_or_update_note")!.invoke({
      name: "Deload Note",
      description: "Kurangi volume 25%",
      startDate: "2026-10-12",
      color: "blue",
    });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events", {
      method: "POST",
      body: {
        category: "NOTE",
        name: "Deload Note",
        description: "Kurangi volume 25%",
        start_date_local: "2026-10-12T00:00:00",
        color: "blue",
      },
    });

    await tools.get("get_workout_library")!.invoke({
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      sport: "Run",
      resolve: true,
    });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events", {
      params: {
        oldest: "2026-01-01",
        newest: "2026-12-31",
        category: "WORKOUT",
        type: "Run",
        resolve: true,
      },
    });

    await tools.get("get_workout_by_id")!.invoke({ eventId: "w-10", resolve: true });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events/w-10", {
      params: { resolve: true },
    });
  });

  it("create_running_workout memvalidasi DSL dan meneruskan error jika DSL tidak valid", async () => {
    const okRes = await tools.get("create_running_workout")!.invoke({
      name: "Tempo Run",
      description: "- 20m 88-92% power",
      startDate: "2026-08-04",
      startTime: "05:00",
    });
    expect(okRes.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i123456/events", {
      method: "POST",
      body: {
        category: "WORKOUT",
        name: "Tempo Run",
        type: "Run",
        description: "- 20m 88-92% power",
        start_date_local: "2026-08-04T05:00:00",
      },
    });

    const badDsl = await tools.get("create_running_workout")!.invoke({
      name: "Broken DSL",
      description: "invalid-without-step-prefix",
      startDate: "2026-08-04",
    });
    expect(badDsl.isError).toBe(true);
    expect(mockIntervalsRequest).toHaveBeenCalledTimes(1);
  });

  it("generate_weekly_plan menghasilkan 7 sesi untuk hari Senin valid dan menolak non-Senin", async () => {
    const okPlan = await tools.get("generate_weekly_plan")!.invoke({
      startDateMonday: "2026-09-21",
      targetHours: 6.0,
    });
    expect(okPlan.isError).toBeUndefined();
    const parsed = JSON.parse((okPlan.content[0] as { text: string }).text) as {
      sessions: unknown[];
      guardrailCompliance: { isCompliant: boolean };
    };
    expect(parsed.sessions).toHaveLength(7);
    expect(parsed.guardrailCompliance.isCompliant).toBe(true);

    const notMonday = await tools.get("generate_weekly_plan")!.invoke({
      startDateMonday: "2026-09-22",
    });
    expect(notMonday.isError).toBe(true);
  });
});
