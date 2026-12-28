import { percentChange } from './format';
import type { Paise } from './money';

export type HoldingInput = { symbol: string; quantity: number; totalCostPaise: Paise };

export type HoldingValue = {
  symbol: string;
  quantity: number;
  avgPricePaise: Paise; // display only
  investedPaise: Paise;
  marketValuePaise: Paise;
  unrealizedPaise: Paise;
  unrealizedPct: number;
};

// Values one holding at the current price.
export function valueHolding(h: HoldingInput, ltpPaise: Paise): HoldingValue {
  const marketValue = h.quantity * ltpPaise;
  const unrealized = marketValue - h.totalCostPaise;
  return {
    symbol: h.symbol,
    quantity: h.quantity,
    avgPricePaise: h.quantity === 0 ? 0 : Math.round(h.totalCostPaise / h.quantity),
    investedPaise: h.totalCostPaise,
    marketValuePaise: marketValue,
    unrealizedPaise: unrealized,
    unrealizedPct: percentChange(unrealized, h.totalCostPaise),
  };
}

export type PortfolioSummary = {
  investedPaise: Paise;
  marketValuePaise: Paise;
  unrealizedPaise: Paise;
  realizedPaise: Paise;
  cashPaise: Paise;
  totalValuePaise: Paise; // cash + market value
};

export function summarize(values: HoldingValue[], cashPaise: Paise, realizedPaise: Paise): PortfolioSummary {
  const invested = values.reduce((a, v) => a + v.investedPaise, 0);
  const market = values.reduce((a, v) => a + v.marketValuePaise, 0);
  return {
    investedPaise: invested,
    marketValuePaise: market,
    unrealizedPaise: market - invested,
    realizedPaise,
    cashPaise,
    totalValuePaise: cashPaise + market,
  };
}
