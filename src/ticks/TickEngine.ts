import type { SimulatedTickSource } from './SimulatedTickSource';
import type { Quote } from './types';

export const NORMAL_MS = 2000;
export const STRESS_MS = 250;

export class TickEngine {
  private timer: ReturnType<typeof setInterval> | null = null;
  private intervalMs = NORMAL_MS;

  constructor(
    private readonly source: SimulatedTickSource,
    private readonly onBatch: (ticks: Quote[]) => void,
  ) {}

  get running(): boolean {
    return this.timer !== null;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tickNow(), this.intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // Also used by pull-to-refresh (AC-6.5).
  tickNow(): void {
    const batch = this.source.nextBatch();
    if (batch.length > 0) this.onBatch(batch);
  }

  setStress(on: boolean): void {
    const wasRunning = this.running;
    this.stop();
    this.intervalMs = on ? STRESS_MS : NORMAL_MS;
    if (wasRunning) this.start();
  }
}
