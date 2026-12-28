import { create } from 'zustand';
import { getDb } from '../data/db';
import {
  bannerText,
  findTriggers,
  validateAlert,
  type Alert,
  type Condition,
  type Trigger,
} from '../domain/alerts';
import { useMarket } from './marketStore';

const BANNER_MS = 4000;
let bannerTimer: ReturnType<typeof setTimeout> | null = null;

type AlertRow = {
  alert_id: string;
  symbol: string;
  condition: Condition;
  target_paise: number;
  status: 'ACTIVE' | 'TRIGGERED';
  created_at: string;
  triggered_at: string | null;
  triggered_price_paise: number | null;
  seen: number;
};

const fromRow = (r: AlertRow): Alert => ({
  alertId: r.alert_id,
  symbol: r.symbol,
  condition: r.condition,
  targetPaise: r.target_paise,
  status: r.status,
  createdAt: r.created_at,
  triggeredAt: r.triggered_at,
  triggeredPricePaise: r.triggered_price_paise,
  seen: r.seen === 1,
});

const unseenCount = (alerts: Alert[]) =>
  alerts.filter((a) => a.status === 'TRIGGERED' && !a.seen).length;

type AlertState = {
  alerts: Alert[];
  unseenTriggered: number;
  banner: string | null;
  setAlerts: (alerts: Alert[]) => void;
  evaluate: (symbol: string, prevPaise: number, nextPaise: number) => void;
  create: (symbol: string, condition: Condition, targetPaise: number) => Promise<string | null>;
  remove: (alertId: string) => Promise<void>;
  markAllSeen: () => void;
};

export const useAlerts = create<AlertState>((set, get) => ({
  alerts: [],
  unseenTriggered: 0,
  banner: null,

  setAlerts: (alerts) => set({ alerts, unseenTriggered: unseenCount(alerts) }),

  evaluate: (symbol, prev, next) => {
    const now = new Date().toISOString();
    const triggers = findTriggers(get().alerts, symbol, prev, next, now);
    if (triggers.length === 0) return;

    const hit = new Map<string, Trigger>(triggers.map((t) => [t.alertId, t] as const));
    const alerts = get().alerts.map((a): Alert => {
      const t = hit.get(a.alertId);
      return t
        ? { ...a, status: 'TRIGGERED', triggeredAt: t.triggeredAt, triggeredPricePaise: t.triggeredPricePaise, seen: false }
        : a;
    });
    const first = alerts.find((a) => a.alertId === triggers[0].alertId)!;

    set({
      alerts,
      unseenTriggered: unseenCount(alerts),
      banner: bannerText(first.symbol, first.condition, first.targetPaise),
    });
    scheduleBannerClear();
    persistTriggers(triggers).catch(() => {
      // Sunday: surface a save error to the user.
    });
  },

  create: async (symbol, condition, targetPaise) => {
    const quote = useMarket.getState().quotes[symbol];
    if (!quote) return 'Price not available yet';

    const activeCount = get().alerts.filter((a) => a.status === 'ACTIVE').length;
    const error = validateAlert(condition, targetPaise, quote.ltpPaise, activeCount);
    if (error) return error;

    const alert: Alert = {
      alertId: newAlertId(),
      symbol,
      condition,
      targetPaise,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      triggeredAt: null,
      triggeredPricePaise: null,
      seen: false,
    };

    const db = await getDb();
    await db.runAsync(
      `INSERT INTO alerts (alert_id, symbol, condition, target_paise, status, created_at, seen)
       VALUES (?, ?, ?, ?, 'ACTIVE', ?, 0)`,
      [alert.alertId, symbol, condition, targetPaise, alert.createdAt],
    );
    set({ alerts: [...get().alerts, alert] });
    return null;
  },

  remove: async (alertId) => {
    const db = await getDb();
    await db.runAsync('DELETE FROM alerts WHERE alert_id = ?', [alertId]);
    const alerts = get().alerts.filter((a) => a.alertId !== alertId);
    set({ alerts, unseenTriggered: unseenCount(alerts) });
  },

  markAllSeen: () => {
    const alerts = get().alerts.map((a): Alert => (a.status === 'TRIGGERED' ? { ...a, seen: true } : a));
    set({ alerts, unseenTriggered: 0 });
    getDb()
      .then((db) => db.runAsync("UPDATE alerts SET seen = 1 WHERE status = 'TRIGGERED'"))
      .catch(() => {});
  },
}));

// Loads saved alerts on launch (AC-6.1).
export async function loadAlerts(): Promise<void> {
  const db = await getDb();
  const rows = await db.getAllAsync<AlertRow>('SELECT * FROM alerts ORDER BY created_at');
  useAlerts.getState().setAlerts(rows.map(fromRow));
}

async function persistTriggers(triggers: Trigger[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const t of triggers) {
      await db.runAsync(
        "UPDATE alerts SET status = 'TRIGGERED', triggered_at = ?, triggered_price_paise = ?, seen = 0 WHERE alert_id = ?",
        [t.triggeredAt, t.triggeredPricePaise, t.alertId],
      );
    }
  });
}

function scheduleBannerClear(): void {
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => useAlerts.setState({ banner: null }), BANNER_MS);
}

function newAlertId(): string {
  return `alt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
