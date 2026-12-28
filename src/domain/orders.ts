import { formatINR, type Paise } from './money';

export type Side = 'BUY' | 'SELL';

export const MAX_QTY = 10000;
export const QTY_RULE = 'Quantity must be a whole number from 1 to 10,000';

export type QtyResult = { ok: true; qty: number } | { ok: false; error: string };

// E1 and E2: commas and spaces are stripped, then the input must be a plain whole
// number in range. Decimals, signs, letters and empty input are all rejected.
export function parseQuantity(raw: string): QtyResult {
  const cleaned = raw.replace(/[,\s]/g, '');
  if (!/^\d+$/.test(cleaned)) return { ok: false, error: QTY_RULE };
  const qty = Number(cleaned);
  if (qty < 1 || qty > MAX_QTY) return { ok: false, error: QTY_RULE };
  return { ok: true, qty };
}

export type OrderInput = {
  symbol: string;
  side: Side;
  qty: number;
  pricePaise: Paise;
  cashPaise: Paise;
  heldQty: number;
  isIndex: boolean;
};

// Returns an error message, or null if the order is valid.
export function validateOrder(o: OrderInput): string | null {
  if (o.isIndex) return 'Indices cannot be traded';
  if (!Number.isInteger(o.qty) || o.qty < 1 || o.qty > MAX_QTY) return QTY_RULE;

  const value = o.qty * o.pricePaise;
  if (o.side === 'BUY' && value > o.cashPaise) {
    return `Insufficient virtual funds. Available: ${formatINR(o.cashPaise)}`;
  }
  if (o.side === 'SELL' && o.qty > o.heldQty) {
    return `You hold only ${o.heldQty} shares of ${o.symbol}`;
  }
  return null;
}
