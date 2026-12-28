import type { SQLiteDatabase } from 'expo-sqlite';
import type { Paise } from './money';
import { validateOrder, type Side } from './orders';
import { applyBuy, applySell, emptyPosition, type Position } from './portfolio';

export class TradeError extends Error {}

export type TradeRequest = {
  symbol: string;
  side: Side;
  qty: number;
  pricePaise: Paise;
  isIndex: boolean;
};

export type TradePlan = {
  position: Position;
  cashPaise: Paise;
  valuePaise: Paise;
  tradePnlPaise: Paise;
};

// Pure: validates and computes the result without touching the database.
// Throws TradeError if the order is invalid.
export function planTrade(pos: Position, cashPaise: Paise, req: TradeRequest): TradePlan {
  const error = validateOrder({ ...req, cashPaise, heldQty: pos.quantity });
  if (error) throw new TradeError(error);

  const next =
    req.side === 'BUY'
      ? applyBuy(pos, req.qty, req.pricePaise)
      : applySell(pos, req.qty, req.pricePaise);
  const value = req.qty * req.pricePaise;

  return {
    position: next,
    cashPaise: req.side === 'BUY' ? cashPaise - value : cashPaise + value,
    valuePaise: value,
    tradePnlPaise: next.realizedPnlPaise - pos.realizedPnlPaise,
  };
}

type HoldingRow = {
  quantity: number;
  total_cost_paise: number;
  realized_pnl_paise: number;
};

// Cash, holding and trade log are written in one transaction (AC-6.2, E9).
// If validation fails, the throw rolls everything back.
export async function executeTrade(db: SQLiteDatabase, req: TradeRequest): Promise<string> {
  const tradeId = newTradeId();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    const acc = await db.getFirstAsync<{ cash_paise: number }>(
      'SELECT cash_paise FROM account WHERE id = 1',
    );
    const h = await db.getFirstAsync<HoldingRow>(
      'SELECT quantity, total_cost_paise, realized_pnl_paise FROM holdings WHERE symbol = ?',
      [req.symbol],
    );
    const pos: Position = h
      ? {
          symbol: req.symbol,
          quantity: h.quantity,
          totalCostPaise: h.total_cost_paise,
          realizedPnlPaise: h.realized_pnl_paise,
        }
      : emptyPosition(req.symbol);

    const plan = planTrade(pos, acc?.cash_paise ?? 0, req);

    await db.runAsync('UPDATE account SET cash_paise = ? WHERE id = 1', [plan.cashPaise]);

    if (plan.position.quantity === 0) {
      await db.runAsync('DELETE FROM holdings WHERE symbol = ?', [req.symbol]);
    } else {
      await db.runAsync(
        `INSERT INTO holdings (symbol, quantity, total_cost_paise, realized_pnl_paise, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(symbol) DO UPDATE SET
           quantity = excluded.quantity,
           total_cost_paise = excluded.total_cost_paise,
           realized_pnl_paise = excluded.realized_pnl_paise,
           updated_at = excluded.updated_at`,
        [
          req.symbol,
          plan.position.quantity,
          plan.position.totalCostPaise,
          plan.position.realizedPnlPaise,
          now,
        ],
      );
    }

    await db.runAsync(
      `INSERT INTO trades (trade_id, symbol, side, quantity, price_paise, value_paise, realized_pnl_paise, executed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [tradeId, req.symbol, req.side, req.qty, req.pricePaise, plan.valuePaise, plan.tradePnlPaise, now],
    );
  });

  return tradeId;
}

// Total realized P&L comes from the trade log, so it survives a holding being deleted.
export async function realizedPnlTotal(db: SQLiteDatabase): Promise<Paise> {
  const row = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(realized_pnl_paise), 0) AS total FROM trades',
  );
  return row?.total ?? 0;
}

function newTradeId(): string {
  return `trd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
