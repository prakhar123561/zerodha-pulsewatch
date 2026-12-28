import { percentChange } from '../domain/format';
import type { Quote } from '../ticks/types';
import { getDb } from './db';

type LastPriceRow = {
  symbol: string;
  ltp_paise: number;
  prev_close_paise: number;
  day_high_paise: number;
  day_low_paise: number;
};

// Reads the last saved prices so the simulator can continue from them after a restart.
export async function loadLastPrices(): Promise<Quote[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<LastPriceRow>('SELECT * FROM last_prices');
  return rows.map((r) => {
    const change = r.ltp_paise - r.prev_close_paise;
    return {
      symbol: r.symbol,
      ltpPaise: r.ltp_paise,
      prevClosePaise: r.prev_close_paise,
      changePaise: change,
      changePct: percentChange(change, r.prev_close_paise),
      dayHighPaise: r.day_high_paise,
      dayLowPaise: r.day_low_paise,
      direction: 'FLAT',
    };
  });
}

// Saves every quote in one transaction. Called when the app goes to the background.
export async function saveLastPrices(quotes: Quote[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const q of quotes) {
      await db.runAsync(
        `INSERT OR REPLACE INTO last_prices
           (symbol, ltp_paise, prev_close_paise, day_high_paise, day_low_paise)
         VALUES (?, ?, ?, ?, ?)`,
        [q.symbol, q.ltpPaise, q.prevClosePaise, q.dayHighPaise, q.dayLowPaise],
      );
    }
  });
}
