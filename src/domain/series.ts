import { clamp, gaussian, hashString, mulberry32 } from '../ticks/random';
import { priceBand } from '../ticks/SimulatedTickSource';
import type { Paise } from './money';

export type Range = '1D' | '1W' | '1M';

// Points per range (Section 5.4).
export const RANGE_POINTS: Record<Range, number> = { '1D': 75, '1W': 125, '1M': 22 };

// Per-point volatility multiplier: 5-minute bars use the base value, 15-minute bars
// and daily closes move more per point.
const STEP_MULTIPLIER: Record<Range, number> = { '1D': 1, '1W': 2, '1M': 10 };

export const MAX_LIVE_POINTS = 400;

export type SeriesInstrument = {
  symbol: string;
  prevClosePaise: number;
  tickSizePaise: number;
  volatility: number;
};

// Builds a series backwards from endPaise, so the last point is always endPaise.
// Clamped to the 90%-110% band of previous close.
export function buildSeries(
  ins: SeriesInstrument,
  range: Range,
  endPaise: Paise,
  rand: () => number,
): Paise[] {
  const count = RANGE_POINTS[range];
  const step = ins.volatility * STEP_MULTIPLIER[range];
  const [floor, ceil] = priceBand(ins.prevClosePaise, ins.tickSizePaise);

  const out: number[] = new Array(count);
  out[count - 1] = endPaise;
  let p = endPaise;
  for (let i = count - 2; i >= 0; i--) {
    const raw = p * (1 - gaussian(rand) * step);
    p = clamp(Math.round(raw / ins.tickSizePaise) * ins.tickSizePaise, floor, ceil);
    out[i] = p;
  }
  return out;
}

// 1W and 1M are built once per session and cached (Section 5.4). Their history is
// built to end at the previous close, then the last point is set to the current LTP,
// so the chart always ends on the live price (AC-3.3).
// 1D is rebuilt from the current LTP each time.
const cache = new Map<string, number[]>();

export function getSeries(ins: SeriesInstrument, range: Range, ltpPaise: Paise): Paise[] {
  if (range === '1D') {
    return buildSeries(ins, '1D', ltpPaise, mulberry32(hashString(`${ins.symbol}|1D|${ltpPaise}`)));
  }
  const key = `${ins.symbol}|${range}`;
  let history = cache.get(key);
  if (!history) {
    history = buildSeries(ins, range, ins.prevClosePaise, mulberry32(hashString(key)));
    cache.set(key, history);
  }
  return [...history.slice(0, -1), ltpPaise];
}

// Each live tick adds at most one point to the 1D chart (AC-3.4).
export function appendTick(points: Paise[], ltpPaise: Paise): Paise[] {
  const next = [...points, ltpPaise];
  return next.length > MAX_LIVE_POINTS ? next.slice(next.length - MAX_LIVE_POINTS) : next;
}

// The line is green when the last point is at or above the first point (AC-3.3).
export function isUpRange(points: Paise[]): boolean {
  if (points.length === 0) return true;
  return points[points.length - 1] >= points[0];
}

export function clearSeriesCache(): void {
  cache.clear();
}
