/**
 * HTTP client untuk Intervals.icu API.
 *
 * Auth: HTTP Basic Auth, username selalu literal "API_KEY",
 * password adalah API key milik athlete dari environment variable `INTERVALS_API_KEY`.
 */

import { config } from "./config.js";
import { calculateRetryDelay, parseRetryAfterHeader } from "./utils/retry.js";
import { SERVER_VERSION } from "./version.js";

export interface ApiError {
  error: true;
  statusCode?: number;
  message: string;
}

export type ApiResult<T> = T | ApiError;

export function isApiError(result: unknown): result is ApiError {
  return typeof result === "object" && result !== null && (result as ApiError).error === true;
}

const FETCH_TIMEOUT_MS = 30_000;
const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;
const MAX_ERROR_SNIPPET_LENGTH = 200;
const STRICT_ATHLETE_ID_REGEX = /^i?\d+$/;

const ERROR_MESSAGES: Record<number, string> = {
  400: "400 Bad Request: Permintaan tidak valid.",
  401: "401 Unauthorized: Cek kembali API key kamu.",
  403: "403 Forbidden: Kamu mungkin tidak punya izin untuk resource ini.",
  404: "404 Not Found: Endpoint atau ID yang diminta tidak ditemukan.",
  405: "405 Method Not Allowed: Metode HTTP tidak didukung pada endpoint ini.",
  409: "409 Conflict: Terjadi konflik data di server.",
  422: "422 Unprocessable Entity: Parameter request tidak valid.",
  429: "429 Too Many Requests: Terlalu banyak request dalam waktu singkat.",
  500: "500 Internal Server Error: Intervals.icu mengalami error internal.",
  502: "502 Bad Gateway: Gangguan sementara di gateway Intervals.icu.",
  503: "503 Service Unavailable: Intervals.icu mungkin sedang down/maintenance.",
  504: "504 Gateway Timeout: Server Intervals.icu tidak merespons tepat waktu.",
};

type ParamValue = string | number | boolean | undefined;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  params?: Record<string, ParamValue | ParamValue[]>;
  body?: unknown;
  maxRetries?: number;
}

function sanitizeText(raw: string, maxLength = MAX_ERROR_SNIPPET_LENGTH): string {
  const cleaned = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength);
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const normalizedBase = config.baseUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseOrigin = new URL(normalizedBase).origin;
  const url = new URL(`${normalizedBase}${normalizedPath}`);

  if (url.origin !== baseOrigin) {
    throw new Error("Path URL tidak diizinkan keluar dari origin Intervals.icu.");
  }

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item !== undefined) url.searchParams.append(key, String(item));
        }
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function formatHttpErrorMessage(status: number, bodyText: string): string {
  const baseMessage = ERROR_MESSAGES[status];
  const snippet = sanitizeText(bodyText, MAX_ERROR_SNIPPET_LENGTH);

  if (baseMessage) {
    if ((status === 400 || status === 422) && snippet) {
      return `${baseMessage} — ${snippet}`;
    }
    return baseMessage;
  }

  return snippet ? `HTTP ${status}: ${snippet}` : `HTTP ${status}`;
}

async function readBodyWithinLimit(
  response: Response,
): Promise<{ text?: string; error?: ApiError }> {
  const contentLengthHeader = response.headers.get("Content-Length");
  if (contentLengthHeader !== null) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_RESPONSE_BYTES) {
      return {
        error: {
          error: true,
          statusCode: response.status,
          message: "Ukuran respons API melebihi batas maksimum 10 MB.",
        },
      };
    }
  }

  const text = await response.text();
  if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE_BYTES) {
    return {
      error: {
        error: true,
        statusCode: response.status,
        message: "Ukuran respons API melebihi batas maksimum 10 MB.",
      },
    };
  }

  return { text };
}

export async function intervalsRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const { method = "GET", params, body, maxRetries = 3 } = options;

  const keyToUse = config.apiKey;
  if (!keyToUse) {
    return {
      error: true,
      message: "API key tidak tersedia. Set environment variable INTERVALS_API_KEY.",
    };
  }

  let url: string;
  try {
    url = buildUrl(path, params);
  } catch (err) {
    return {
      error: true,
      message: `URL request tidak valid: ${sanitizeText(err instanceof Error ? err.message : String(err))}`,
    };
  }

  const basicAuth = Buffer.from(`API_KEY:${keyToUse}`).toString("base64");
  const headers: Record<string, string> = {
    Authorization: `Basic ${basicAuth}`,
    Accept: "application/json",
    "User-Agent": `intervals-icu-mcp/${SERVER_VERSION}`,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const isIdempotent = method === "GET";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        redirect: "error",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });

      if (response.status === 429 && attempt < maxRetries) {
        const retryAfterSeconds = parseRetryAfterHeader(response.headers.get("Retry-After"));
        const delay = calculateRetryDelay(attempt, retryAfterSeconds);

        console.error(
          `[intervals-icu-mcp] Rate limited (429). Retry ${attempt + 1}/${maxRetries} dalam ${delay}ms...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      const bodyResult = await readBodyWithinLimit(response);
      if (bodyResult.error) {
        return bodyResult.error;
      }

      const text = bodyResult.text ?? "";
      if (!response.ok) {
        return {
          error: true,
          statusCode: response.status,
          message: formatHttpErrorMessage(response.status, text),
        };
      }

      if (!text) {
        return {} as T;
      }

      try {
        return JSON.parse(text) as T;
      } catch {
        return {
          error: true,
          statusCode: response.status,
          message: `Respons API bukan JSON valid (HTTP ${response.status}).`,
        };
      }
    } catch (err) {
      const safeErrorMsg = sanitizeText(err instanceof Error ? err.message : String(err));
      if (isIdempotent && attempt < maxRetries) {
        const delay = calculateRetryDelay(attempt);
        console.error(
          `[intervals-icu-mcp] Request error, retry ${attempt + 1}/${maxRetries}: ${safeErrorMsg}`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      return {
        error: true,
        message: `Request error: ${safeErrorMsg}`,
      };
    }
  }

  return {
    error: true,
    message: "429 Too Many Requests: Semua retry habis. Coba lagi nanti.",
  };
}

/**
 * Resolve athleteId dari argumen tool atau fallback `INTERVALS_ATHLETE_ID`.
 * Menerima "0", "self" (dinormalkan ke "0"), angka, atau format `i<angka>`.
 */
export function resolveAthleteId(athleteId?: string): { id?: string; error?: string } {
  const raw = (athleteId !== undefined ? athleteId : config.athleteId).trim();
  if (!raw) {
    return {
      error:
        "athleteId tidak diberikan dan INTERVALS_ATHLETE_ID tidak diset di environment.",
    };
  }

  if (raw === "0" || raw === "self") {
    return { id: "0" };
  }

  if (!STRICT_ATHLETE_ID_REGEX.test(raw)) {
    return {
      error: `athleteId tidak valid: "${sanitizeText(raw, 50)}". Gunakan "0", "self", angka, atau format i+angka.`,
    };
  }

  return { id: raw.startsWith("i") ? raw : `i${raw}` };
}
