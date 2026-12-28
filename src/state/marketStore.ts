import { create } from 'zustand';
import type { Quote } from '../ticks/types';

type MarketState = {
  quotes: Record<string, Quote>;
  applyBatch: (ticks: Quote[]) => void;
  hydrate: (quotes: Quote[]) => void;
};

// Each batch makes one set() call. Quotes that did not change keep the same
// object reference, so their row selectors return the same value and skip re-rendering.
export const useMarket = create<MarketState>((set) => ({
  quotes: {},
  applyBatch: (ticks) =>
    set((state) => {
      const quotes = { ...state.quotes };
      for (const t of ticks) quotes[t.symbol] = t;
      return { quotes };
    }),
  hydrate: (list) =>
    set(() => ({ quotes: Object.fromEntries(list.map((q) => [q.symbol, q])) })),
}));
