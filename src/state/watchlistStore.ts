import { create } from 'zustand';
import { getDb } from '../data/db';

export const WATCHLIST_LIMIT = 50;
const UNDO_MS = 4000; // AC-1.5

type Removed = { symbol: string; index: number; timer: ReturnType<typeof setTimeout> };
let removed: Removed | null = null;

type WatchlistState = {
  symbols: string[];
  pendingUndo: string | null; // symbol shown in the Undo snackbar
  load: () => Promise<void>;
  add: (symbol: string) => Promise<string | null>; // returns an error message or null
  remove: (symbol: string) => Promise<void>;
  undoRemove: () => void;
};

export const useWatchlist = create<WatchlistState>((set, get) => ({
  symbols: [],
  pendingUndo: null,

  load: async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<{ symbol: string }>(
      'SELECT symbol FROM watchlist ORDER BY position',
    );
    set({ symbols: rows.map((r) => r.symbol) });
  },

  add: async (symbol) => {
    await finalizePending();
    const current = get().symbols;
    if (current.includes(symbol)) return 'Already in your watchlist';
    if (current.length >= WATCHLIST_LIMIT) return `Watchlist is full (${WATCHLIST_LIMIT})`;
    const symbols = [...current, symbol];
    await save(symbols);
    set({ symbols });
    return null;
  },

  remove: async (symbol) => {
    await finalizePending(); // an earlier removal becomes permanent first
    const symbols = get().symbols;
    const index = symbols.indexOf(symbol);
    if (index === -1) return;

    const timer = setTimeout(() => {
      void finalizePending();
    }, UNDO_MS);
    removed = { symbol, index, timer };
    set({ symbols: symbols.filter((s) => s !== symbol), pendingUndo: symbol });
  },

  undoRemove: () => {
    if (!removed) return;
    clearTimeout(removed.timer);
    const { symbol, index } = removed;
    removed = null;
    const symbols = [...get().symbols];
    symbols.splice(Math.min(index, symbols.length), 0, symbol);
    set({ symbols, pendingUndo: null });
  },
}));

// Saves the removal to the database once the undo window closes.
async function finalizePending(): Promise<void> {
  if (!removed) return;
  clearTimeout(removed.timer);
  removed = null;
  await save(useWatchlist.getState().symbols);
  useWatchlist.setState({ pendingUndo: null });
}

// Rewrites the whole list in one transaction, so positions stay in order.
async function save(symbols: string[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM watchlist');
    for (const [position, symbol] of symbols.entries()) {
      await db.runAsync('INSERT INTO watchlist (symbol, position) VALUES (?, ?)', [symbol, position]);
    }
  });
}
