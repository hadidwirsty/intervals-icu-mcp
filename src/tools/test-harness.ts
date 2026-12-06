import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { vi } from "vitest";
import { z } from "zod";

import type { CallToolResult, ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";

export interface RegisteredToolConfig {
  title?: string;
  description?: string;
  annotations?: ToolAnnotations;
  inputSchema?: Record<string, z.ZodTypeAny>;
}

export interface CapturedTool {
  name: string;
  config: RegisteredToolConfig;
  invoke: (args?: Record<string, unknown>) => Promise<CallToolResult>;
}

type ToolCallback = (args: Record<string, unknown>) => Promise<CallToolResult> | CallToolResult;

export function captureRegisteredTools(
  registerFn: (server: McpServer) => void,
): Map<string, CapturedTool> {
  const server = new McpServer({ name: "test-harness-server", version: "0.1.0" });
  const tools = new Map<string, CapturedTool>();

  const spy = vi.spyOn(server, "registerTool");
  spy.mockImplementation(((name: string, config: RegisteredToolConfig, cb: ToolCallback) => {
    const schema = z.object(config.inputSchema ?? {});
    tools.set(name, {
      name,
      config,
      invoke: async (args: Record<string, unknown> = {}): Promise<CallToolResult> => {
        const parsed = schema.safeParse(args);
        if (!parsed.success) {
          const message = parsed.error.issues
            .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
            .join("; ");
          return {
            isError: true,
            content: [{ type: "text", text: `Validasi input gagal: ${message}` }],
          };
        }
        return await cb(parsed.data);
      },
    });
    return {} as ReturnType<McpServer["registerTool"]>;
  }) as McpServer["registerTool"]);

  registerFn(server);
  spy.mockRestore();

  return tools;
}
