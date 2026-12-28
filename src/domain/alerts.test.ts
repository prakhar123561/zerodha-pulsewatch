import { findTriggers, validateAlert, type Alert } from './alerts';

const above: Alert = {
  alertId: 'alt_1', symbol: 'INFY', condition: 'ABOVE', targetPaise: 160000,
  status: 'ACTIVE', createdAt: '2026-12-03T10:00:00+05:30',
  triggeredAt: null, triggeredPricePaise: null, seen: false,
};
const NOW = '2026-12-03T11:44:58+05:30';

describe('alert crossing', () => {
  it('P8: ABOVE 1,600.00 triggers once when the price crosses from 1,599.95 to 1,600.10', () => {
    const hits = findTriggers([above], 'INFY', 159995, 160010, NOW);
    expect(hits).toHaveLength(1);
    expect(hits[0].triggeredPricePaise).toBe(160010);
  });

  it('P9: an alert that has already triggered does not fire again', () => {
    const triggered: Alert = { ...above, status: 'TRIGGERED', triggeredAt: NOW, triggeredPricePaise: 160010, seen: false };
    expect(findTriggers([triggered], 'INFY', 160010, 161000, NOW)).toHaveLength(0);
  });

  it('P10: BELOW 1,550.00 triggers when the price lands exactly on the target', () => {
    const below: Alert = { ...above, alertId: 'alt_2', condition: 'BELOW', targetPaise: 155000 };
    expect(findTriggers([below], 'INFY', 155100, 155000, NOW)).toHaveLength(1);
  });

  it('ignores alerts for other symbols', () => {
    expect(findTriggers([above], 'TCS', 159995, 160010, NOW)).toHaveLength(0);
  });
});

describe('alert validation', () => {
  it('AC-5.2: ABOVE with target at or below LTP is blocked', () => {
    expect(validateAlert('ABOVE', 160000, 160000, 0)).toBe('Price is already above ₹1,600.00');
  });

  it('AC-5.2: BELOW with target at or above LTP is blocked', () => {
    expect(validateAlert('BELOW', 160000, 159000, 0)).toBe('Price is already below ₹1,600.00');
  });

  it('AC-5.5: a 21st active alert is blocked', () => {
    expect(validateAlert('ABOVE', 200000, 160000, 20)).toBe('You can have at most 20 active alerts');
  });

  it('a valid alert passes', () => {
    expect(validateAlert('ABOVE', 160000, 159000, 3)).toBeNull();
  });
});
