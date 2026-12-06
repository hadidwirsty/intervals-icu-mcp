import { describe, expect, it } from "vitest";

import { formatHMS, formatMMSS } from "./formatters.js";

describe("formatMMSS", () => {
  it("memformat detik ke MM:SS dengan pembulatan sebelum pemecahan menit/detik", () => {
    expect(formatMMSS(240)).toBe("4:00");
    expect(formatMMSS(299.6)).toBe("5:00");
    expect(formatMMSS(59.9)).toBe("1:00");
    expect(formatMMSS(315)).toBe("5:15");
  });

  it("mendukung padMinutes = true serta fallback aman untuk nilai negatif atau non-finite", () => {
    expect(formatMMSS(65, true)).toBe("01:05");
    expect(formatMMSS(-5)).toBe("0:00");
    expect(formatMMSS(Number.NaN, true)).toBe("00:00");
    expect(formatMMSS(Number.POSITIVE_INFINITY, false)).toBe("0:00");
  });
});

describe("formatHMS", () => {
  it("memformat durasi pada style 'colon' untuk <1 jam dan >=1 jam termasuk alwaysShowHours", () => {
    expect(formatHMS(125, { style: "colon" })).toBe("02:05");
    expect(formatHMS(3599.6, { style: "colon" })).toBe("1:00:00");
    expect(formatHMS(125, { style: "colon", alwaysShowHours: true })).toBe("0:02:05");
    expect(formatHMS(-1, { style: "colon" })).toBe("00:00");
    expect(formatHMS(Number.NaN, { style: "colon", alwaysShowHours: true })).toBe("0:00:00");
  });

  it("memformat durasi pada style 'compact' dengan dan tanpa alwaysShowHours", () => {
    expect(formatHMS(300, { style: "compact" })).toBe("5m00s");
    expect(formatHMS(5405, { style: "compact" })).toBe("1h30m05s");
    expect(formatHMS(300, { style: "compact", alwaysShowHours: true })).toBe("0h05m00s");
    expect(formatHMS(-10, { style: "compact" })).toBe("0m00s");
    expect(formatHMS(Number.NaN, { style: "compact", alwaysShowHours: true })).toBe("0h00m00s");
  });
});
