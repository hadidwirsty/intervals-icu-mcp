// src/types.test.ts
import { describe, expect, it } from "vitest";
import { errorResult, jsonResult, toToolResult } from "./types.js";

describe("shared MCP result helpers", () => {
  it("toToolResult membungkus ApiError sebagai CallToolResult isError: true", () => {
    const res = toToolResult({ error: true, statusCode: 404, message: "Not Found" });
    expect(res).toEqual({
      isError: true,
      content: [{ type: "text", text: "Not Found" }],
    });
  });

  it("toToolResult menserialisasi payload sukses sebagai JSON terformat", () => {
    const res = toToolResult({ ctl: 42 });
    expect(res.isError).toBeUndefined();
    expect(res.content[0]).toEqual({ type: "text", text: JSON.stringify({ ctl: 42 }, null, 2) });
  });

  it("errorResult menghasilkan CallToolResult error standar", () => {
    expect(errorResult("Parameter invalid")).toEqual({
      isError: true,
      content: [{ type: "text", text: "Parameter invalid" }],
    });
  });

  it("jsonResult menghasilkan CallToolResult JSON terformat", () => {
    const res = jsonResult({ vdot: 31.4 });
    expect(res.isError).toBeUndefined();
    expect(res.content[0]).toEqual({ type: "text", text: JSON.stringify({ vdot: 31.4 }, null, 2) });
  });
});
