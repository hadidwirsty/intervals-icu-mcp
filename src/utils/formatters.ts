/**
 * Shared pure formatters untuk durasi dan pace agar pembulatan pecahan detik
 * selalu dilakukan sebelum pemecahan menit/detik (menghindari bug "4:60").
 */

export interface FormatHmsOptions {
  style?: "colon" | "compact";
  alwaysShowHours?: boolean;
}

export function formatMMSS(totalSeconds: number, padMinutes = false): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return padMinutes ? "00:00" : "0:00";
  }

  const rounded = Math.round(totalSeconds);
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  const minuteStr = padMinutes ? minutes.toString().padStart(2, "0") : String(minutes);

  return `${minuteStr}:${seconds.toString().padStart(2, "0")}`;
}

export function formatHMS(
  totalSeconds: number,
  options: FormatHmsOptions = {},
): string {
  const { style = "colon", alwaysShowHours = false } = options;

  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    if (style === "compact") {
      return alwaysShowHours ? "0h00m00s" : "0m00s";
    }
    return alwaysShowHours ? "0:00:00" : "00:00";
  }

  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const pad = (n: number): string => n.toString().padStart(2, "0");

  if (style === "compact") {
    if (hours > 0 || alwaysShowHours) {
      return `${hours}h${pad(minutes)}m${pad(seconds)}s`;
    }
    return `${minutes}m${pad(seconds)}s`;
  }

  if (hours > 0 || alwaysShowHours) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
