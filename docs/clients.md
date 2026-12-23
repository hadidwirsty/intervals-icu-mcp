# Connecting an MCP client

[Overview](../README.md) · [Tool reference](tools.md)

Build the server first. Replace the example path with the absolute path to the compiled entry point. If the client cannot resolve `node`, use the path printed by `command -v node`. Merge the server entry with existing settings and restart the client.

For **Claude Desktop**, **Antigravity**, or **Cursor**, use the following entry in the client's MCP configuration if it accepts `mcpServers`. For **Cline or Roo Code**, add the same entry through the extension's MCP settings. Leave automatic approval disabled for write operations.

```json
{
  "mcpServers": {
    "intervals-icu": {
      "command": "node",
      "args": ["/absolute/path/to/intervals-icu-mcp/dist/index.js"],
      "env": { "INTERVALS_ATHLETE_ID": "self" }
    }
  }
}
```

## Connect an account

1. Find the personal API key under Developer in [Intervals.icu settings](https://intervals.icu/settings).
2. Supply `INTERVALS_API_KEY` to the server process through the client's private environment settings. For a local environment file outside the repository, prepend `--env-file=/absolute/path/to/private.env` to the Node argument list. Keep the compiled script path last.
3. Restart the server and request `get_events` for a short date range. Confirm the athlete and dates before enabling any writes.

| Variable | Use |
|---|---|
| `INTERVALS_API_KEY` | Required for authenticated API calls. Local plan generation works without it. |
| `INTERVALS_ATHLETE_ID` | Optional default athlete. `self` and `0` normalize to `0`. Calls with an explicit athlete ID override the default. |
| `INTERVALS_API_BASE_URL` | Optional HTTPS override subject to the [host validation rules](../src/config.ts). Defaults to `https://intervals.icu/api/v1`. |

## Troubleshooting

- **No tools appear.** Check the Node executable, rebuild with `pnpm build`, and restart the client. The server communicates over stdio and does not open a web page.
- **The draft works but account queries fail.** Verify that the server process received the key and that the selected athlete is accessible. Never paste the key into a chat or a tool argument.
- **A write times out.** Read back the relevant calendar or item before retrying to avoid duplicates.
