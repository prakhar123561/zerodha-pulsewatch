import { applyBuy, applySell, avgPricePaise, emptyPosition } from './portfolio';

describe('average cost P&L', () => {
  it('P1: worked example matches to the paisa', () => {
    let p = applyBuy(emptyPosition('INFY'), 10, 150000);
    p = applyBuy(p, 5, 156050);
    expect(p.totalCostPaise).toBe(2280250);
    expect(avgPricePaise(p)).toBe(152017);

    p = applySell(p, 6, 160000);
    expect(p.quantity).toBe(9);
    expect(p.totalCostPaise).toBe(1368150);
    expect(p.realizedPnlPaise).toBe(47900);
    expect(avgPricePaise(p)).toBe(152017);
  });

  it('P2: selling everything returns cost to exactly zero', () => {
    let p = applyBuy(emptyPosition('INFY'), 10, 150000);
    p = applyBuy(p, 5, 156050);
    p = applySell(p, 6, 160000);
    p = applySell(p, 9, 150000);
    expect(p.quantity).toBe(0);
    expect(p.totalCostPaise).toBe(0);
    expect(p.realizedPnlPaise).toBe(29750);
  });

  it('P3: buys at fractional prices average correctly', () => {
    let p = applyBuy(emptyPosition('X'), 3, 10005);
    p = applyBuy(p, 2, 10010);
    expect(p.totalCostPaise).toBe(50035);
    expect(avgPricePaise(p)).toBe(10007);
  });
});
