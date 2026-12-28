import { formatINR, type Paise } from './money';

export type Condition = 'ABOVE' | 'BELOW';
export type AlertStatus = 'ACTIVE' | 'TRIGGERED';

export type Alert = {
  alertId: string;
  symbol: string;
  condition: Condition;
  targetPaise: Paise;
  status: AlertStatus;
  createdAt: string;
  triggeredAt: string | null;
  triggeredPricePaise: Paise | null;
  seen: boolean;
};

export const MAX_ACTIVE_ALERTS = 20;

// Crossing rules (AC-5.3):
// ABOVE: previous < target <= next. BELOW: previous > target >= next.
export function crossed(cond: Condition, prev: Paise, next: Paise, target: Paise): boolean {
  return cond === 'ABOVE' ? prev < target && target <= next : prev > target && target >= next;
}

// AC-5.1, AC-5.2, AC-5.5. Returns an error message or null.
export function validateAlert(
  cond: Condition,
  targetPaise: Paise,
  ltpPaise: Paise,
  activeCount: number,
): string | null {
  if (targetPaise <= 0) return 'Target must be greater than zero';
  if (activeCount >= MAX_ACTIVE_ALERTS) return `You can have at most ${MAX_ACTIVE_ALERTS} active alerts`;
  if (cond === 'ABOVE' && targetPaise <= ltpPaise) return `Price is already above ${formatINR(targetPaise)}`;
  if (cond === 'BELOW' && targetPaise >= ltpPaise) return `Price is already below ${formatINR(targetPaise)}`;
  return null;
}

export type Trigger = {
  alertId: string;
  triggeredPricePaise: Paise;
  triggeredAt: string;
};

// Pure: which ACTIVE alerts for this symbol fire on this tick.
// Only ACTIVE alerts can fire, so each alert triggers at most once (P9).
export function findTriggers(
  alerts: Alert[],
  symbol: string,
  prev: Paise,
  next: Paise,
  nowIso: string,
): Trigger[] {
  return alerts
    .filter((a) => a.status === 'ACTIVE' && a.symbol === symbol && crossed(a.condition, prev, next, a.targetPaise))
    .map((a) => ({ alertId: a.alertId, triggeredPricePaise: next, triggeredAt: nowIso }));
}

// "INFY crossed above ₹1,600.00"
export function bannerText(symbol: string, cond: Condition, targetPaise: Paise): string {
  return `${symbol} crossed ${cond === 'ABOVE' ? 'above' : 'below'} ${formatINR(targetPaise)}`;
}
