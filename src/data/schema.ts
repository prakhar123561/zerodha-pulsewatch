export const TABLES = [
  'instruments',
  'watchlist',
  'watchlists',
  'watchlist_items',
  'account',
  'holdings',
  'trades',
  'alerts',
  'last_prices',
  'meta',
] as const;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS instruments (
  symbol TEXT PRIMARY KEY, name TEXT NOT NULL, exchange TEXT NOT NULL, type TEXT NOT NULL,
  prev_close_paise INTEGER NOT NULL, tick_size_paise INTEGER NOT NULL, volatility REAL NOT NULL, sector TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS watchlist (
  symbol TEXT PRIMARY KEY, position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS watchlists (
  list_id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS watchlist_items (
  list_id INTEGER NOT NULL, symbol TEXT NOT NULL, position INTEGER NOT NULL,
  PRIMARY KEY (list_id, symbol)
);
CREATE TABLE IF NOT EXISTS account (
  id INTEGER PRIMARY KEY CHECK (id = 1), cash_paise INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS holdings (
  symbol TEXT PRIMARY KEY, quantity INTEGER NOT NULL, total_cost_paise INTEGER NOT NULL,
  realized_pnl_paise INTEGER NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS trades (
  trade_id TEXT PRIMARY KEY, symbol TEXT NOT NULL, side TEXT NOT NULL, quantity INTEGER NOT NULL,
  price_paise INTEGER NOT NULL, value_paise INTEGER NOT NULL, realized_pnl_paise INTEGER NOT NULL,
  executed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS alerts (
  alert_id TEXT PRIMARY KEY, symbol TEXT NOT NULL, condition TEXT NOT NULL, target_paise INTEGER NOT NULL,
  status TEXT NOT NULL, created_at TEXT NOT NULL, triggered_at TEXT, triggered_price_paise INTEGER,
  seen INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS last_prices (
  symbol TEXT PRIMARY KEY, ltp_paise INTEGER NOT NULL, prev_close_paise INTEGER NOT NULL,
  day_high_paise INTEGER NOT NULL, day_low_paise INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY, value TEXT NOT NULL
);
`;
