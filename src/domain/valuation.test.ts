import { summarize, valueHolding } from './valuation';

describe('valuation', () => {
  it('9 INFY at ₹1,580.25 has market value ₹14,222.25, unrealized ₹540.75 (3.95%)', () => {
    const v = valueHolding({ symbol: 'INFY', quantity: 9, totalCostPaise: 1368150 }, 158025);
    expect(v.marketValuePaise).toBe(1422225);
    expect(v.unrealizedPaise).toBe(54075);
    expect(v.unrealizedPct).toBe(3.95);
    expect(v.avgPricePaise).toBe(152017);
  });

  it('total value is cash plus market value, and realized P&L is passed through', () => {
    const v = valueHolding({ symbol: 'INFY', quantity: 9, totalCostPaise: 1368150 }, 158025);
    const s = summarize([v], 98679750, 47900);
    expect(s.totalValuePaise).toBe(98679750 + 1422225);
    expect(s.realizedPaise).toBe(47900);
  });
});
