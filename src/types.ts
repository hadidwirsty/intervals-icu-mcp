/**
 * Shared types dan helper kecil dipakai di semua tool modules.
 */

import { isApiError } from "./client.js";

import type { ApiResult } from "./client.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

/** Bungkus hasil ApiResult<T> jadi CallToolResult MCP standar (text content + isError flag). */
export function toToolResult(result: ApiResult<unknown>): CallToolResult {
  if (isApiError(result)) {
    return errorResult(result.message);
  }
  return jsonResult(result);
}

export function errorResult(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}
