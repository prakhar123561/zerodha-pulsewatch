import type { Instrument } from '../data/instruments';
import { percentChange } from '../domain/format';
import { clamp, gaussian } from './random';
import type { Quote } from './types';

const MOVE_CHANCE = 0.4; // about 40% of instruments move on each tick

// Allowed band: 90% to 110% of previous close, rounded inward to the tick size.
// Integer arithmetic only, so no floating-point drift at the edges.
export function priceBand(prevClosePaise: number, tickSizePaise: number): [number, number] {
  const floor = Math.ceil((prevClosePaise * 9) / (10 * tickSizePaise)) * tickSizePaise;
  const ceil = Math.floor((prevClosePaise * 11) / (10 * tickSizePaise)) * tickSizePaise;
  return [floor, ceil];
}

export class SimulatedTickSource {
  private readonly ltp = new Map<string, number>();
  private readonly high = new Map<string, number>();
  private readonly low = new Map<string, number>();

  constructor(
    private readonly instruments: Instrument[],
    private readonly rand: () => number,
    saved: Quote[] = [],
  ) {
    const savedBy = new Map<string, Quote>(saved.map((q) => [q.symbol, q] as const));
    for (const ins of instruments) {
      const s = savedBy.get(ins.symbol);
      const start = s?.ltpPaise ?? ins.prevClosePaise;
      this.ltp.set(ins.symbol, start);
      this.high.set(ins.symbol, s?.dayHighPaise ?? start);
      this.low.set(ins.symbol, s?.dayLowPaise ?? start);
    }
  }

  // Returns only the instruments whose price changed on this tick.
  nextBatch(): Quote[] {
    const out: Quote[] = [];
    for (const ins of this.instruments) {
      if (this.rand() >= MOVE_CHANCE) continue;

      const prev = this.ltp.get(ins.symbol)!;
      const [lo, hi] = priceBand(ins.prevClosePaise, ins.tickSizePaise);
      const raw = prev * (1 + gaussian(this.rand) * ins.volatility);
      const next = clamp(Math.round(raw / ins.tickSizePaise) * ins.tickSizePaise, lo, hi);
      if (next === prev) continue;

      this.ltp.set(ins.symbol, next);
      this.high.set(ins.symbol, Math.max(this.high.get(ins.symbol)!, next));
      this.low.set(ins.symbol, Math.min(this.low.get(ins.symbol)!, next));
      out.push(this.quoteFor(ins, prev));
    }
    return out;
  }

  // Current state of every instrument, used to save last prices.
  getSnapshot(): Quote[] {
    return this.instruments.map((ins) => {
      const ltp = this.ltp.get(ins.symbol)!;
      return this.quoteFor(ins, ltp);
    });
  }

  private quoteFor(ins: Instrument, prev: number): Quote {
    const ltp = this.ltp.get(ins.symbol)!;
    const change = ltp - ins.prevClosePaise;
    return {
      symbol: ins.symbol,
      ltpPaise: ltp,
      prevClosePaise: ins.prevClosePaise,
      changePaise: change,
      changePct: percentChange(change, ins.prevClosePaise),
      dayHighPaise: this.high.get(ins.symbol)!,
      dayLowPaise: this.low.get(ins.symbol)!,
      direction: ltp > prev ? 'UP' : ltp < prev ? 'DOWN' : 'FLAT',
    };
  }
}
