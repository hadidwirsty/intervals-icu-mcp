/**
 * Kalkulator Aerobic Decoupling & Cardiac Drift Engine.
 */

export interface DriftInput {
  heartrateStream: number[];
  powerOrSpeedStream: number[];
}

export interface DriftOutput {
  efHalf1: number;
  efHalf2: number;
  decouplingPct: number;
  status: "MINIMAL" | "CONTROLLED" | "EXCESSIVE";
  advice: string;
  validPointsUsed: number;
  droppedPoints: number;
  warning?: string;
}

export function analyzeCardiacDrift(input: DriftInput): DriftOutput {
  const { heartrateStream, powerOrSpeedStream } = input;
  const minLen = Math.min(heartrateStream.length, powerOrSpeedStream.length);
  const maxLen = Math.max(heartrateStream.length, powerOrSpeedStream.length);

  if (minLen < 10) {
    throw new Error("Stream data terlalu pendek untuk analisis cardiac drift (minimal 10 data point).");
  }

  const validPairs: Array<{ hr: number; pwr: number }> = [];
  for (let i = 0; i < minLen; i++) {
    const hr = heartrateStream[i];
    const pwr = powerOrSpeedStream[i];
    if (
      hr !== undefined &&
      pwr !== undefined &&
      Number.isFinite(hr) &&
      hr > 0 &&
      Number.isFinite(pwr) &&
      pwr > 0
    ) {
      validPairs.push({ hr, pwr });
    }
  }

  const droppedPoints = minLen - validPairs.length;
  if (validPairs.length < 10) {
    throw new Error(
      `Data valid terlalu sedikit setelah menyaring ${droppedPoints} dropout sensor (minimal 10 data point valid).`,
    );
  }

  const half = Math.floor(validPairs.length / 2);
  const half1 = validPairs.slice(0, half);
  const half2 = validPairs.slice(half);

  const avgHr1 = half1.reduce((acc, p) => acc + p.hr, 0) / half1.length;
  const avgHr2 = half2.reduce((acc, p) => acc + p.hr, 0) / half2.length;
  const avgPwr1 = half1.reduce((acc, p) => acc + p.pwr, 0) / half1.length;
  const avgPwr2 = half2.reduce((acc, p) => acc + p.pwr, 0) / half2.length;

  const ef1 = avgHr1 > 0 ? avgPwr1 / avgHr1 : 0;
  const ef2 = avgHr2 > 0 ? avgPwr2 / avgHr2 : 0;

  const decouplingPct = ef1 > 0 ? Number(((1 - ef2 / ef1) * 100).toFixed(2)) : 0;

  let status: "MINIMAL" | "CONTROLLED" | "EXCESSIVE" = "CONTROLLED";
  let advice = "";

  if (decouplingPct < 3.0) {
    status = "MINIMAL";
    advice = "Aerobic engine sangat solid & efisien. Cardiac drift minimal (<3%).";
  } else if (decouplingPct <= 5.0) {
    status = "CONTROLLED";
    advice = "Cardiac drift terkendali (3–5%). Fondasi aerobik bekerja baik.";
  } else {
    status = "EXCESSIVE";
    advice = "Cardiac drift signifikan (>5%). Indikasi kelelahan kardiovaskular, dehidrasi, atau akumulasi keletihan.";
  }

  const warnings: string[] = [];
  if (maxLen > 0 && (maxLen - minLen) / maxLen > 0.1) {
    warnings.push(
      `Panjang stream heartrate (${heartrateStream.length}) dan power/speed (${powerOrSpeedStream.length}) berbeda > 10%; dianalisis pada ${minLen} titik awal.`,
    );
  }
  if (droppedPoints > 0) {
    warnings.push(
      `${droppedPoints} titik dropout sensor (<= 0 atau non-finite) disaring sebelum kalkulasi.`,
    );
  }

  return {
    efHalf1: Number(ef1.toFixed(3)),
    efHalf2: Number(ef2.toFixed(3)),
    decouplingPct,
    status,
    advice,
    validPointsUsed: validPairs.length,
    droppedPoints,
    ...(warnings.length > 0 ? { warning: warnings.join(" ") } : {}),
  };
}
