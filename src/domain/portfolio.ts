import { Paise } from './money';

export type Position = {
  symbol: string;
  quantity: number;
  totalCostPaise: Paise;
  realizedPnlPaise: Paise;
};

export const emptyPosition = (symbol: string): Position => ({
  symbol,
  quantity: 0,
  totalCostPaise: 0,
  realizedPnlPaise: 0,
});

// Display only. Never feed this back into the math.
export function avgPricePaise(p: Position): Paise {
  return p.quantity === 0 ? 0 : Math.round(p.totalCostPaise / p.quantity);
}

export function applyBuy(p: Position, qty: number, pricePaise: Paise): Position {
  return {
    ...p,
    quantity: p.quantity + qty,
    totalCostPaise: p.totalCostPaise + qty * pricePaise,
  };
}

export function applySell(p: Position, qty: number, pricePaise: Paise): Position {
  // Rounding rule: round half up on the cost removed.
  const costRemoved = Math.round((p.totalCostPaise * qty) / p.quantity);
  const proceeds = qty * pricePaise;
  return {
    ...p,
    quantity: p.quantity - qty,
    totalCostPaise: p.totalCostPaise - costRemoved,
    realizedPnlPaise: p.realizedPnlPaise + proceeds - costRemoved,
  };
}
