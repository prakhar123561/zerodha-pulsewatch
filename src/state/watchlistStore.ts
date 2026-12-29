import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getDb } from '../data/db';
import { validateListName } from '../domain/watchlists';

export const WATCHLIST_LIMIT = 50; // per list
const UNDO_MS = 4000; // AC-1.5

export type ListMeta = { id: number; name: string };

type Removed = {
  symbol: string;
  index: number;
  listId: number;
  timer: ReturnType<typeof setTimeout>;
};
let removed: Removed | null = null;

type WatchlistState = {
  lists: ListMeta[];
  activeListId: number | null;
  symbols: string[]; // symbols of the active list
  pendingUndo: string | null;
  load: () => Promise<void>;
  switchList: (id: number) => Promise<void>;
  createList: (name: string) => Promise<string | null>; // returns an error message or null
  deleteList: (id: number) => Promise<void>;
  add: (symbol: string) => Promise<string | null>;
  remove: (symbol: string) => Promise<void>;
  undoRemove: () => void;
};

export const useWatchlist = create<WatchlistState>((set, get) => ({
  lists: [],
  activeListId: null,
  symbols: [],
  pendingUndo: null,

  load: async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<{ list_id: number; name: string }>(
      'SELECT list_id, name FROM watchlists ORDER BY position, list_id',
    );
    const lists = rows.map((r) => ({ id: r.list_id, name: r.name }));
    const current = get().activeListId;
    const activeListId = lists.some((l) => l.id === current) ? current : (lists[0]?.id ?? null);
    const symbols = activeListId === null ? [] : await readItems(db, activeListId);
    set({ lists, activeListId, symbols });
  },

  switchList: async (id) => {
    if (id === get().activeListId) return;
    await finalizePending(); // a pending removal belongs to the list being left
    const db = await getDb();
    const symbols = await readItems(db, id);
    set({ activeListId: id, symbols });
  },

  createList: async (rawName) => {
    const { lists } = get();
    const result = validateListName(
      rawName,
      lists.map((l) => l.name),
      lists.length,
    );
    if (!result.ok) return result.error;

    await finalizePending();
    const db = await getDb();
        await db.runAsync('INSERT INTO watchlists (name, position) VALUES (?, ?)', [
      result.name,
      lists.length,
    ]);
    // Read the ID back by name instead of trusting lastInsertRowId.
    const row = await db.getFirstAsync<{ list_id: number }>(
      'SELECT list_id FROM watchlists WHERE name = ?',
      [result.name],
    );
    if (!row) return 'Could not create the list';
    const id = row.list_id;
    set({ lists: [...get().lists, { id, name: result.name }], activeListId: id, symbols: [] });
    return null;
  },

  deleteList: async (id) => {
    if (get().lists.length <= 1) return; // always keep one list
    await finalizePending();
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM watchlist_items WHERE list_id = ?', [id]);
      await db.runAsync('DELETE FROM watchlists WHERE list_id = ?', [id]);
    });

    const lists = get().lists.filter((l) => l.id !== id);
    if (get().activeListId !== id) {
      set({ lists });
      return;
    }
    const nextId = lists[0].id;
    const symbols = await readItems(db, nextId);
    set({ lists, activeListId: nextId, symbols });
  },

  add: async (symbol) => {
    await finalizePending();
    const { activeListId, symbols } = get();
    if (activeListId === null) return 'No list selected';
    if (symbols.includes(symbol)) return 'Already in this watchlist';
    if (symbols.length >= WATCHLIST_LIMIT) return `Watchlist is full (${WATCHLIST_LIMIT})`;

    const next = [...symbols, symbol];
    await saveList(activeListId, next);
    set({ symbols: next });
    return null;
  },

  remove: async (symbol) => {
    await finalizePending(); // an earlier removal becomes permanent first
    const { activeListId, symbols } = get();
    const index = symbols.indexOf(symbol);
    if (index === -1 || activeListId === null) return;

    const timer = setTimeout(() => {
      void finalizePending();
    }, UNDO_MS);
    removed = { symbol, index, listId: activeListId, timer };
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

async function readItems(db: SQLiteDatabase, listId: number): Promise<string[]> {
  const rows = await db.getAllAsync<{ symbol: string }>(
    'SELECT symbol FROM watchlist_items WHERE list_id = ? ORDER BY position',
    [listId],
  );
  return rows.map((r) => r.symbol);
}

// Rewrites one list in a single transaction, so positions stay in order.
async function saveList(listId: number, symbols: string[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM watchlist_items WHERE list_id = ?', [listId]);
    for (const [position, symbol] of symbols.entries()) {
      await db.runAsync('INSERT INTO watchlist_items (list_id, symbol, position) VALUES (?, ?, ?)', [
        listId,
        symbol,
        position,
      ]);
    }
  });
}

// Saves a pending removal once the undo window closes, or when the user acts again.
async function finalizePending(): Promise<void> {
  if (!removed) return;
  clearTimeout(removed.timer);
  const { listId } = removed;
  removed = null;
  const state = useWatchlist.getState();
  if (state.activeListId === listId) {
    await saveList(listId, state.symbols);
  }
  useWatchlist.setState({ pendingUndo: null });
}
