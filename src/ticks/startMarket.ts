import { AppState } from 'react-native';
import { loadLastPrices, saveLastPrices } from '../data/lastPrices';
import { INSTRUMENTS } from '../data/instruments';
import { useAlerts } from '../state/alertStore';
import { useMarket } from '../state/marketStore';
import { mulberry32 } from './random';
import { SimulatedTickSource } from './SimulatedTickSource';
import { TickEngine } from './TickEngine';

let activeEngine: TickEngine | null = null;

// Used by pull-to-refresh (AC-6.5).
export function refreshTicks(): void {
  activeEngine?.tickNow();
}

// Long-pressing the SIMULATED label switches between 2-second and 250 ms ticks.
export function setStressMode(on: boolean): void {
  activeEngine?.setStress(on);
}

// Starts the simulator. It continues from the last saved prices (AC-6.1), feeds each
// batch to the store and the alert checks, and pauses in the background (AC-2.5, E10).
// Returns a cleanup function.
export async function startMarket(seed: number = Date.now()): Promise<() => void> {
  const saved = await loadLastPrices().catch(() => []);
  const source = new SimulatedTickSource(INSTRUMENTS, mulberry32(seed), saved);

  // Show prices right away, before the first tick.
  const initial = source.getSnapshot();
  useMarket.getState().hydrate(initial);

  // Alerts compare against the restored price, not the previous close.
  const lastLtp = new Map<string, number>(initial.map((q) => [q.symbol, q.ltpPaise] as const));

  const engine = new TickEngine(source, (ticks) => {
    useMarket.getState().applyBatch(ticks);
    for (const t of ticks) {
      const prev = lastLtp.get(t.symbol) ?? t.prevClosePaise;
      lastLtp.set(t.symbol, t.ltpPaise);
      useAlerts.getState().evaluate(t.symbol, prev, t.ltpPaise);
    }
  });

  const save = () => {
    saveLastPrices(source.getSnapshot()).catch(() => {
      // Sunday: surface a save error.
    });
  };

  activeEngine = engine;
  engine.start();
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      engine.start();
    } else {
      engine.stop();
      save();
    }
  });

  return () => {
    activeEngine = null;
    engine.stop();
    save();
    sub.remove();
  };
}
