import * as SQLite from 'expo-sqlite';
import { DEFAULT_WATCHLIST } from './instruments';
import { SCHEMA_SQL, TABLES } from './schema';

export const STARTING_CASH_PAISE = 100_000_000; // ₹10,00,000.00

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndSeed().catch((e) => {
      dbPromise = null; // allow a retry on the next call
      throw e;
    });
  }
  return dbPromise;
}

async function openAndSeed(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('pulsewatch.db');
  await db.execAsync(SCHEMA_SQL);
  await db.runAsync('INSERT OR IGNORE INTO account (id, cash_paise) VALUES (1, ?)', [STARTING_CASH_PAISE]);
  await migrateToMultipleWatchlists(db);
  return db;
}

// Moves the single watchlist into the multi-list tables. Runs once.
// Existing users keep their symbols. New installs start with the default list.
async function migrateToMultipleWatchlists(db: SQLite.SQLiteDatabase): Promise<void> {
  const done = await db.getFirstAsync("SELECT value FROM meta WHERE key = 'lists_v2'");
  if (done) return;

  await db.withTransactionAsync(async () => {
    // 'seeded' was written by the Week 1 build, so its presence means an existing user.
    const hadSingleList = (await db.getFirstAsync("SELECT value FROM meta WHERE key = 'seeded'")) !== null;
    const symbols = hadSingleList
      ? (await db.getAllAsync<{ symbol: string }>('SELECT symbol FROM watchlist ORDER BY position')).map(
          (r) => r.symbol,
        )
      : DEFAULT_WATCHLIST;

        await db.runAsync("INSERT INTO watchlists (name, position) VALUES ('Watchlist', 0)");
    const row = await db.getFirstAsync<{ list_id: number }>(
      "SELECT list_id FROM watchlists WHERE name = 'Watchlist'",
    );
    const listId = row!.list_id;
    for (const [position, symbol] of symbols.entries()) {
      await db.runAsync('INSERT INTO watchlist_items (list_id, symbol, position) VALUES (?, ?, ?)', [
        listId,
        symbol,
        position,
      ]);
    }
    await db.runAsync("INSERT INTO meta (key, value) VALUES ('lists_v2', '1')");
  });
}

// Used by the "Reset app data" flow (AC-6.4). Drops every table and rebuilds them.
export async function resetDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await getDb();
  for (const table of TABLES) {
    await db.execAsync(`DROP TABLE IF EXISTS ${table}`);
  }
  dbPromise = null;
  return getDb();
}
