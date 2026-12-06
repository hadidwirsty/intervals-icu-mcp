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

import { registerCustomItemTools } from "./customItems.js";
import { captureRegisteredTools } from "./test-harness.js";

describe("custom item tools", () => {
  const tools = captureRegisteredTools(registerCustomItemTools);

  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveAthleteId.mockReturnValue({ id: "i555755" });
    mockIntervalsRequest.mockResolvedValue({ id: 42, name: "Custom EF" });
  });

  it("mendaftarkan 5 custom item tools tanpa apiKey dan memberi destructiveHint pada delete_custom_item", () => {
    expect(tools.size).toBe(5);
    for (const tool of tools.values()) {
      expect("apiKey" in (tool.config.inputSchema ?? {})).toBe(false);
    }
    expect(tools.get("get_custom_items")?.config.annotations?.readOnlyHint).toBe(true);
    expect(tools.get("get_custom_item_by_id")?.config.annotations?.readOnlyHint).toBe(true);
    expect(tools.get("delete_custom_item")?.config.annotations?.destructiveHint).toBe(true);
  });

  it("get_custom_items & get_custom_item_by_id memanggil endpoint benar dan menolak itemId <= 0", async () => {
    const listRes = await tools.get("get_custom_items")!.invoke({});
    expect(listRes.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/custom-item");

    const itemRes = await tools.get("get_custom_item_by_id")!.invoke({ itemId: 42 });
    expect(itemRes.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/custom-item/42");

    const invalidId = await tools.get("get_custom_item_by_id")!.invoke({ itemId: 0 });
    expect(invalidId.isError).toBe(true);
    const negId = await tools.get("get_custom_item_by_id")!.invoke({ itemId: -5 });
    expect(negId.isError).toBe(true);
  });

  it("create_custom_item memvalidasi boundedJsonObjectSchema & mengirim POST payload", async () => {
    const res = await tools.get("create_custom_item")!.invoke({
      name: "AeT Efficiency",
      itemType: "ACTIVITY_CHART",
      content: { type: "numeric", aggregate: "AVERAGE" },
      visibility: "PRIVATE",
    });

    expect(res.isError).toBeUndefined();
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/custom-item", {
      method: "POST",
      body: {
        name: "AeT Efficiency",
        type: "ACTIVITY_CHART",
        content: { type: "numeric", aggregate: "AVERAGE" },
        visibility: "PRIVATE",
      },
    });

    const tooDeep = await tools.get("create_custom_item")!.invoke({
      name: "Deep",
      itemType: "ACTIVITY_CHART",
      content: { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } },
    });
    expect(tooDeep.isError).toBe(true);
  });

  it("update_custom_item & delete_custom_item memanggil PUT/DELETE dan menangani ApiError", async () => {
    await tools.get("update_custom_item")!.invoke({
      itemId: 42,
      name: "Updated Chart",
    });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/custom-item/42", {
      method: "PUT",
      body: { name: "Updated Chart" },
    });

    mockIntervalsRequest.mockResolvedValueOnce({ error: true, statusCode: 403, message: "403 Forbidden" });
    const errRes = await tools.get("delete_custom_item")!.invoke({ itemId: 42 });
    expect(mockIntervalsRequest).toHaveBeenCalledWith("/athlete/i555755/custom-item/42", {
      method: "DELETE",
    });
    expect(errRes.isError).toBe(true);
    expect(errRes.content[0]).toEqual({ type: "text", text: "403 Forbidden" });
  });
});
