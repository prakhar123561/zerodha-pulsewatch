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

  const seeded = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'seeded'");
  if (!seeded) {
    await db.withTransactionAsync(async () => {
      for (const [position, symbol] of DEFAULT_WATCHLIST.entries()) {
        await db.runAsync('INSERT INTO watchlist (symbol, position) VALUES (?, ?)', [symbol, position]);
      }
      await db.runAsync("INSERT INTO meta (key, value) VALUES ('seeded', '1')");
    });
  }
  return db;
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
