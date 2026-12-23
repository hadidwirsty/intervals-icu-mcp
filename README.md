# Intervals.icu MCP

![Intervals.icu MCP · 41 tools for training analysis and planning](docs/assets/readme/hero.svg)

Inspect a recorded run, compare weekly training loads, or draft a week of workouts from an MCP client. This TypeScript server exposes 41 tools over stdio. A separate set of six optional skills coordinates multi-step running workflows.

[Client setup](docs/clients.md) · [41 tools](docs/tools.md) · [Workflow guide](docs/WORKFLOWS-GUIDE.md) · [MIT](LICENSE)

## Try a local plan

You can generate a draft without an account or a calendar write. For development, use Node.js 22.12+ on the 22.x line or Node.js 24 with pnpm 10.

```sh
git clone https://github.com/hadidwirsty/intervals-icu-mcp.git
cd intervals-icu-mcp
pnpm install --frozen-lockfile
pnpm build
```

In your MCP client, add a stdio server with `node` as the command and the absolute path to `dist/index.js` as its argument. Restart the server and check that 41 tools appear. See [configuration examples](docs/clients.md) for client setup and account access.

> Use only `generate_weekly_plan` to draft the week starting Monday, June 1, 2026. Set a six-hour target and request two quality sessions. Show the returned daily durations. Do not publish anything.

```json
{
  "startDateMonday": "2026-06-01",
  "targetHours": 6,
  "qualitySessionsCount": 2
}
```

![Local draft. Daily minutes from Monday to Sunday are 0, 55, 45, 45, 45, 35 and 75. Total 300 minutes.](docs/assets/readme/example.svg)

The six-hour target is an input. This example returns **300 minutes** of running, including 30 minutes of sub-threshold work. Compare the returned `totalRunningMinutes` and individual sessions with the requested target before scheduling anything.

## Explore the tools

| Task | Example request | Implementation |
|---|---|---|
| Review a run | Show my last run’s laps and compare the work intervals. | [Activities](src/tools/activities.ts) |
| Compare training load | Compare the last two weeks using recorded fitness data. | [Wellness](src/tools/wellness.ts) · [Load](src/tools/load.ts) |
| Inspect pacing | Estimate pace zones from a recent time trial and show the inputs. | [Calculators](src/tools/calculator.ts) |
| Check equipment | List my running shoes and their recorded distances. | [Gear](src/tools/gear.ts) |
| Plan a week | Compare a draft with existing events without changing the calendar. | [Events](src/tools/events.ts) |

## Read and write operations

**33 tools read or compute. Eight can change account data.** Check the athlete, dates, item IDs, and proposed changes in the client before approving a write. Keep automatic approval off for these calls.

| Effect | Tools |
|---|---|
| Post an activity comment | `add_activity_message` |
| Create or update a calendar entry | `add_or_update_planned_workout`, `add_or_update_note` |
| Publish a structured workout | `create_running_workout` |
| Create or edit a custom item | `create_custom_item`, `update_custom_item` |
| Delete an event or custom item | `delete_event`, `delete_custom_item` |

Account requests require `INTERVALS_API_KEY` in the server environment. Keep credentials and athlete exports private. Review the data your MCP client shares with its model provider.

## Architecture

```mermaid
flowchart TD
  C["MCP client"] -->|stdio| R["Tool registration"]
  R --> L["Local calculations and drafts"]
  R --> Q["Account queries"]
  R --> W["Eight write tools"]
  Q --> H["HTTP client"]
  W --> H
  H --> A["Intervals.icu API"]
```

[Registration](src/index.ts) groups the tools by domain. The [HTTP client](src/client.ts) handles API requests. The [weekly plan handler](src/tools/events.ts) returns a draft directly. Publishing uses a separate tool.

## Optional running workflows

These commands are instructions for compatible agent hosts. They are separate from the server’s 41 registered tools. Workflows that request Garmin data also need [Garmin Connect MCP](https://github.com/hadidwirsty/garmin-connect-mcp).

[`/cek-kesiapan`](.agents/skills/cek-kesiapan/SKILL.md) · [`/lapor-lari`](.agents/skills/lapor-lari/SKILL.md) · [`/jadwal-minggu`](.agents/skills/jadwal-minggu/SKILL.md) · [`/kalibrasi-atlet`](.agents/skills/kalibrasi-atlet/SKILL.md) · [`/panduan-kekuatan`](.agents/skills/panduan-kekuatan/SKILL.md) · [`/strategi-lomba`](.agents/skills/strategi-lomba/SKILL.md)

Readiness scores, pace projections, and aerobic classifications depend on recorded inputs and thresholds. Missing samples and stale training zones can change the output. Treat these as training estimates, not clinical diagnoses.

## Development

```sh
pnpm typecheck
pnpm test
pnpm build
```

The suite includes [HTTP behavior](src/client.test.ts), [calendar operations](src/tools/events.test.ts), and [custom item requests](src/tools/customItems.test.ts). The optional reference submodule is unnecessary for building the server.

[GitHub profile](https://github.com/hadidwirsty) · [MIT license](LICENSE)
