import { create } from 'zustand';
import { getDb, STARTING_CASH_PAISE } from '../data/db';
import { realizedPnlTotal } from '../domain/executeTrade';
import type { Paise } from '../domain/money';
import type { Side } from '../domain/orders';

export type HoldingRow = { symbol: string; quantity: number; totalCostPaise: Paise };

export type TradeRow = {
  tradeId: string;
  symbol: string;
  side: Side;
  quantity: number;
  pricePaise: Paise;
  valuePaise: Paise;
  realizedPnlPaise: Paise;
  executedAt: string;
};

type HoldingDb = { symbol: string; quantity: number; total_cost_paise: number };
type TradeDb = {
  trade_id: string;
  symbol: string;
  side: Side;
  quantity: number;
  price_paise: number;
  value_paise: number;
  realized_pnl_paise: number;
  executed_at: string;
};

type PortfolioState = {
  cashPaise: Paise;
  realizedPaise: Paise;
  holdings: HoldingRow[];
  trades: TradeRow[];
  refresh: () => Promise<void>;
};

export const usePortfolio = create<PortfolioState>((set) => ({
  cashPaise: STARTING_CASH_PAISE,
  realizedPaise: 0,
  holdings: [],
  trades: [],

  refresh: async () => {
    const db = await getDb();
    const acc = await db.getFirstAsync<{ cash_paise: number }>(
      'SELECT cash_paise FROM account WHERE id = 1',
    );
    const holdings = await db.getAllAsync<HoldingDb>(
      'SELECT symbol, quantity, total_cost_paise FROM holdings WHERE quantity > 0 ORDER BY symbol',
    );
    const trades = await db.getAllAsync<TradeDb>(
      `SELECT trade_id, symbol, side, quantity, price_paise, value_paise, realized_pnl_paise, executed_at
       FROM trades ORDER BY executed_at DESC LIMIT 20`,
    );
    const realized = await realizedPnlTotal(db);

    set({
      cashPaise: acc?.cash_paise ?? STARTING_CASH_PAISE,
      realizedPaise: realized,
      holdings: holdings.map((h) => ({
        symbol: h.symbol,
        quantity: h.quantity,
        totalCostPaise: h.total_cost_paise,
      })),
      trades: trades.map((t) => ({
        tradeId: t.trade_id,
        symbol: t.symbol,
        side: t.side,
        quantity: t.quantity,
        pricePaise: t.price_paise,
        valuePaise: t.value_paise,
        realizedPnlPaise: t.realized_pnl_paise,
        executedAt: t.executed_at,
      })),
    });
  },
}));
