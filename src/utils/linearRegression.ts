import type { HistoricalPoint } from '../types/market.ts';

export interface LinearRegressionModel {
  slope: number; // COP per day
  intercept: number;
  rSquared: number; // 0..1 goodness of fit
  stdError: number;
}

export interface ForecastPoint {
  dayOffset: number; // 1..7
  date: string;
  label: string;
  wholesale: number;
  wholesaleLow: number;
  wholesaleHigh: number;
  retail: number;
  retailLow: number;
  retailHigh: number;
}

export interface ProductForecastResult {
  wholesaleModel: LinearRegressionModel;
  retailModel: LinearRegressionModel;
  points: ForecastPoint[];
  projectedWholesale7d: number;
  projectedRetail7d: number;
  expectedChangeWholesalePct: number;
  expectedChangeRetailPct: number;
}

const SHORT_MONTHS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

function fitSimpleLinearRegression(values: number[]): LinearRegressionModel {
  const n = values.length;
  if (n < 2) {
    return {
      slope: 0,
      intercept: values[0] ?? 0,
      rSquared: 0,
      stdError: 0,
    };
  }

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    const dy = values[i] - meanY;
    num += dx * dy;
    den += dx * dx;
  }

  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const predicted = intercept + slope * i;
    const err = values[i] - predicted;
    ssRes += err * err;
    const tot = values[i] - meanY;
    ssTot += tot * tot;
  }

  const rSquared =
    ssTot === 0 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
  const stdError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0;

  return { slope, intercept, rSquared, stdError };
}

function roundCop(value: number): number {
  return Math.max(500, Math.round(value / 10) * 10);
}

export function compute7DayForecast(
  dailyHistory: HistoricalPoint[],
  currentWholesale: number,
  currentRetail: number
): ProductForecastResult {
  const wholesaleSeries = dailyHistory.map((p) => p.wholesale);
  const retailSeries = dailyHistory.map((p) => p.retail);

  const wholesaleModel = fitSimpleLinearRegression(wholesaleSeries);
  const retailModel = fitSimpleLinearRegression(retailSeries);

  const n = dailyHistory.length;
  const lastDateStr =
    dailyHistory[n - 1]?.date ?? new Date().toISOString().slice(0, 10);
  const baseDate = new Date(`${lastDateStr}T12:00:00Z`);

  const points: ForecastPoint[] = [];

  // Anchor day-1 projection smoothly from regression line evaluated at n..n+6
  for (let d = 1; d <= 7; d++) {
    const x = n - 1 + d;
    const futureDate = new Date(baseDate);
    futureDate.setUTCDate(baseDate.getUTCDate() + d);

    const rawW = wholesaleModel.intercept + wholesaleModel.slope * x;
    const rawR = retailModel.intercept + retailModel.slope * x;

    // Confidence margin widens gently over horizon (sqrt(d))
    const marginW = wholesaleModel.stdError * (1 + Math.sqrt(d) * 0.35);
    const marginR = retailModel.stdError * (1 + Math.sqrt(d) * 0.35);

    const w = roundCop(rawW);
    const r = Math.max(roundCop(w * 1.15), roundCop(rawR));

    const dayNum = String(futureDate.getUTCDate()).padStart(2, '0');
    const mon = SHORT_MONTHS[futureDate.getUTCMonth()];

    points.push({
      dayOffset: d,
      date: futureDate.toISOString().slice(0, 10),
      label: `${dayNum} ${mon}`,
      wholesale: w,
      wholesaleLow: roundCop(rawW - marginW),
      wholesaleHigh: roundCop(rawW + marginW),
      retail: r,
      retailLow: roundCop(rawR - marginR),
      retailHigh: roundCop(rawR + marginR),
    });
  }

  const lastPt = points[points.length - 1];
  const projectedWholesale7d = lastPt?.wholesale ?? currentWholesale;
  const projectedRetail7d = lastPt?.retail ?? currentRetail;

  const expectedChangeWholesalePct =
    currentWholesale > 0
      ? ((projectedWholesale7d - currentWholesale) / currentWholesale) * 100
      : 0;
  const expectedChangeRetailPct =
    currentRetail > 0
      ? ((projectedRetail7d - currentRetail) / currentRetail) * 100
      : 0;

  return {
    wholesaleModel,
    retailModel,
    points,
    projectedWholesale7d,
    projectedRetail7d,
    expectedChangeWholesalePct,
    expectedChangeRetailPct,
  };
}
