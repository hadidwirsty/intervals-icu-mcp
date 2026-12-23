# Intervals.icu tool reference

[Overview](../README.md) · [Client setup](clients.md)

The 41 tools below are grouped by the modules in [src/tools](../src/tools/). **Write** means the call can change remote data. Other rows read data or calculate a result. Check the schema returned by `tools/list` for required arguments.

## Activities & Streams (6 tools)

| Tool | Access | Purpose |
|---|---|---|
| `get_activities` | Read / compute | Fetch activities within a date range (`athleteId`, `startDate`, `endDate`, `limit`). |
| `get_activity_details` | Read / compute | Retrieve full telemetry, metrics, and athlete physiological values for an activity ID. |
| `get_activity_intervals` | Read / compute | Extract lap and work/rest interval breakdowns. |
| `get_activity_streams` | Read / compute | Access time-series stream data (`watts`, `heartrate`, `cadence`, `velocity_smooth`, `altitude`) with optional `downsampleSec` and `maxPoints` limits. |
| `get_activity_messages` | Read / compute | Read activity comments and notes. |
| `add_activity_message` | **Write** | Post coaching feedback directly to an activity. |

## Athlete Biometrics & Zones (2 tools)

| Tool | Access | Purpose |
|---|---|---|
| `get_athlete_profile` | Read / compute | Retrieve athlete profile (FTP/CP, LTHR, Max HR, weight, resting HR). |
| `get_training_zones` | Read / compute | Access power, heart rate, and pace training zone boundaries. |

## Calculator & Matrix (4 tools)

| Tool | Access | Purpose |
|---|---|---|
| `calculate_vdot` | Read / compute | Estimate VDOT from a race or time trial. |
| `calculate_pace_zones` | Read / compute | Compute 5 pace training zones (Easy, Marathon, Threshold, Interval, Repetition). |
| `calculate_nsa_matrix` | Read / compute | Generate Norwegian Singles Copeland interval matrix (Fast, Medium, Long) with target paces and power. |
| `calculate_cp_3_12` | Read / compute | Solve 2-point 3/12 Critical Power & W', predict Split Test 12' targets from 10s + 3', audit 0–90 day validity, and classify GAGAL v3 Levels (0–6) with Garmin vs. Stryd/Coros brand isolation. |

## Physiology & Endurance Intelligence (9 tools)

| Tool | Access | Purpose |
|---|---|---|
| `predict_race_time` | Read / compute | Predict race finish time and pace (5K, 10K, HM, FM, or custom distance) from VDOT with CTL/TSB adjustments. |
| `calculate_taper_plan` | Read / compute | Generate structured tapering schedule (A/B/C Taper) for peak freshness. |
| `analyze_cardiac_drift` | Read / compute | Compute Efficiency Factor (EF) and Aerobic Decoupling % from raw telemetry streams. |
| `calculate_readiness_score` | Read / compute | Combine available training and recovery inputs into a rule-based score. |
| `calculate_rhr_baseline` | Read / compute | Compute dynamic resting heart rate (RHR) baseline range and rolling averages from historical readings. |
| `calculate_race_fueling` | Read / compute | Model carbohydrate and hydration assumptions for a race scenario. |
| `diagnose_aerobic_base` | Read / compute | Compare pace relationships with rule-based thresholds. The name is retained for API compatibility. The output is a training estimate. |
| `calculate_hadd_zones` | Read / compute | Calculate John Hadd absolute HR training zones and Sub-T baseline. |
| `estimate_aerobic_threshold` | Read / compute | Estimate Aerobic Threshold (AeT / VT1) from Max HR and drift telemetry. |

## Training Load & Periodization (2 tools)

| Tool | Access | Purpose |
|---|---|---|
| `analyze_training_load` | Read / compute | Summarize recent and longer-term load and changes in training volume. |
| `calculate_weekly_budget` | Read / compute | Estimate a weekly volume budget from recent training history. |

## Calendar & Structured Events (9 tools)

| Tool | Access | Purpose |
|---|---|---|
| `get_events` | Read / compute | Retrieve calendar items (planned workouts, notes, races) in a date range. |
| `get_event_by_id` | Read / compute | Get detailed event data by ID. |
| `delete_event` | **Write** | Remove calendar events by ID. |
| `add_or_update_planned_workout` | **Write** | Create or update planned workout events. |
| `add_or_update_note` | **Write** | Add text notes to calendar dates. |
| `get_workout_library` | Read / compute | Search workout template library. |
| `get_workout_by_id` | Read / compute | Get workout template details. |
| `create_running_workout` | **Write** | Validate and publish structured running workouts to Intervals.icu calendar using Text DSL. |
| `generate_weekly_plan` | Read / compute | Draft a week locally. This call does not publish events. |

## Custom Items (5 tools)

| Tool | Access | Purpose |
|---|---|---|
| `get_custom_items` | Read / compute | List custom charts, fields, or interval fields. |
| `get_custom_item_by_id` | Read / compute | Retrieve specific custom item. |
| `create_custom_item` | **Write** | Create a new custom item. |
| `update_custom_item` | **Write** | Update custom item metadata. |
| `delete_custom_item` | **Write** | Remove a custom item. |

## Gear (1 tool)

| Tool | Access | Purpose |
|---|---|---|
| `get_gear_list` | Read / compute | List registered running shoes and gear with accumulated mileage (cached 30m). |

## Power Curves (1 tool)

| Tool | Access | Purpose |
|---|---|---|
| `get_athlete_power_curves` | Read / compute | Fetch running power duration curves (cached 60m). |

## Wellness & Fitness Time-Series (2 tools)

| Tool | Access | Purpose |
|---|---|---|
| `get_wellness_data` | Read / compute | Retrieve daily wellness entries (sleep score, HRV, resting HR, fatigue, soreness, weight). |
| `get_fitness_chart` | Read / compute | Retrieve time-series fitness data (`ctl`, `atl`, `tsb`, `rampRate`, `eftp`). |
