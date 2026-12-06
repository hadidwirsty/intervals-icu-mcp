/**
 * Konfigurasi environment untuk Intervals.icu MCP Server.
 */

export interface Config {
  apiKey: string;
  athleteId: string;
  baseUrl: string;
}

const DEFAULT_BASE_URL = "https://intervals.icu/api/v1";
const ALLOWED_BASE_HOSTNAME = "intervals.icu";
const ATHLETE_ID_REGEX = /^(0|self|i?\d+)$/;

function validateBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("[intervals-icu-mcp] INTERVALS_API_BASE_URL tidak valid: gagal mem-parsing URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error(
      `[intervals-icu-mcp] INTERVALS_API_BASE_URL tidak valid: protokol harus https: (diterima "${parsed.protocol}").`,
    );
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(
      "[intervals-icu-mcp] INTERVALS_API_BASE_URL tidak valid: tidak boleh mengandung kredensial, query, atau fragment.",
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  const isAllowedHost =
    hostname === ALLOWED_BASE_HOSTNAME || hostname.endsWith(`.${ALLOWED_BASE_HOSTNAME}`);
  if (!isAllowedHost) {
    throw new Error(
      `[intervals-icu-mcp] INTERVALS_API_BASE_URL tidak valid: host "${hostname}" di luar allowlist intervals.icu.`,
    );
  }

  return parsed.toString().replace(/\/+$/, "");
}

export function loadConfig(): Config {
  const apiKey = (process.env.INTERVALS_API_KEY ?? "").trim();
  const athleteId = (process.env.INTERVALS_ATHLETE_ID ?? "").trim();
  const rawBaseUrl = (process.env.INTERVALS_API_BASE_URL ?? "").trim() || DEFAULT_BASE_URL;

  const baseUrl = validateBaseUrl(rawBaseUrl);

  if (athleteId !== "" && !ATHLETE_ID_REGEX.test(athleteId)) {
    throw new Error(
      "[intervals-icu-mcp] INTERVALS_ATHLETE_ID tidak valid: format yang diterima adalah 0, self, angka, atau prefix i+angka.",
    );
  }

  if (!apiKey) {
    console.error(
      "[intervals-icu-mcp] WARNING: INTERVALS_API_KEY belum diset. Set lewat environment variable server.",
    );
  }

  return { apiKey, athleteId, baseUrl };
}

export const config: Config = loadConfig();
