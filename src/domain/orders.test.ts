import { parseQuantity, QTY_RULE, validateOrder } from './orders';
import { planTrade } from './executeTrade';
import { emptyPosition } from './portfolio';

const buy = { symbol: 'INFY', side: 'BUY' as const, qty: 1, pricePaise: 150000, isIndex: false };

describe('order validation', () => {
  it('P4: buy costing more than cash is rejected and nothing changes', () => {
    const pos = emptyPosition('INFY');
    expect(() => planTrade(pos, 1000000, { ...buy, qty: 1000 })).toThrow(
      'Insufficient virtual funds. Available: ₹10,000.00',
    );
  });

  it('P5: selling more than held is rejected', () => {
    const pos = { ...emptyPosition('INFY'), quantity: 9, totalCostPaise: 1368150 };
    expect(() => planTrade(pos, 0, { ...buy, side: 'SELL', qty: 10, pricePaise: 160000 })).toThrow(
      'You hold only 9 shares of INFY',
    );
  });

  it('P6: quantities 0, -5, 2.5 and empty are rejected with the rule message', () => {
    for (const raw of ['0', '-5', '2.5', '']) {
      const r = parseQuantity(raw);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe(QTY_RULE);
    }
  });

  it('E2: commas and spaces are stripped before validation', () => {
    expect(parseQuantity('1,000')).toEqual({ ok: true, qty: 1000 });
    expect(parseQuantity(' 25 ')).toEqual({ ok: true, qty: 25 });
  });

  it('E2: quantities above 10,000 are rejected', () => {
    const r = parseQuantity('10001');
    expect(r.ok).toBe(false);
  });

  it('P7: buying an index is rejected', () => {
    const err = validateOrder({
      symbol: 'NIFTY 50', side: 'BUY', qty: 1, pricePaise: 2423225,
      cashPaise: 100000000, heldQty: 0, isIndex: true,
    });
    expect(err).toBe('Indices cannot be traded');
  });

  it('E3: a buy costing exactly the available cash is allowed', () => {
    const plan = planTrade(emptyPosition('INFY'), 1000000, { ...buy, qty: 1, pricePaise: 1000000 });
    expect(plan.cashPaise).toBe(0);
  });
});
