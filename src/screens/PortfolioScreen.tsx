import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../components/EmptyState';
import { formatSignedPaise, formatSignedPct } from '../domain/format';
import { formatINR, type Paise } from '../domain/money';
import { summarize, valueHolding } from '../domain/valuation';
import { useMarket } from '../state/marketStore';
import { usePortfolio } from '../state/portfolioStore';

const UP = '#1B7F3B';
const DOWN = '#C62828';
const FLAT = '#666666';
const toneColor = (paise: Paise) => (paise > 0 ? UP : paise < 0 ? DOWN : FLAT);

export function PortfolioScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void };
}) {
  const insets = useSafeAreaInsets();
  const cashPaise = usePortfolio((s) => s.cashPaise);
  const realizedPaise = usePortfolio((s) => s.realizedPaise);
  const holdings = usePortfolio((s) => s.holdings);
  const trades = usePortfolio((s) => s.trades);
  const refresh = usePortfolio((s) => s.refresh);
  const quotes = useMarket((s) => s.quotes);

  useEffect(() => {
    refresh().catch(() => {
      // Sunday: show "Couldn't load saved data".
    });
  }, [refresh]);

  // Each holding uses the live price. Before the first tick, fall back to average cost.
  const values = useMemo(
    () =>
      holdings.map((h) =>
        valueHolding(h, quotes[h.symbol]?.ltpPaise ?? Math.round(h.totalCostPaise / h.quantity)),
      ),
    [holdings, quotes],
  );
  const summary = useMemo(
    () => summarize(values, cashPaise, realizedPaise),
    [values, cashPaise, realizedPaise],
  );

  return (
    <ScrollView
      style={[styles.screen, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Portfolio</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Total value</Text>
        <Text style={styles.total}>{formatINR(summary.totalValuePaise)}</Text>
        <Row label="Cash" value={formatINR(summary.cashPaise)} />
        <Row label="Invested" value={formatINR(summary.investedPaise)} />
        <Row label="Market value" value={formatINR(summary.marketValuePaise)} />
        <Row
          label="Unrealized P&L"
          value={formatSignedPaise(summary.unrealizedPaise)}
          color={toneColor(summary.unrealizedPaise)}
        />
        <Row
          label="Realized P&L"
          value={formatSignedPaise(summary.realizedPaise)}
          color={toneColor(summary.realizedPaise)}
        />
      </View>

      <Text style={styles.section}>Holdings</Text>
      {values.length === 0 ? (
        <EmptyState
          message="No holdings yet."
          actionLabel="Open a stock"
          onAction={() => navigation.navigate('Watchlist')}
        />
      ) : (
        values.map((v) => (
          <View key={v.symbol} style={styles.item}>
            <View style={styles.itemTop}>
              <Text style={styles.symbol}>{v.symbol}</Text>
              <Text style={[styles.itemPnl, { color: toneColor(v.unrealizedPaise) }]}>
                {formatSignedPaise(v.unrealizedPaise)} ({formatSignedPct(v.unrealizedPct)})
              </Text>
            </View>
            <Text style={styles.itemSub}>
              {v.quantity} shares · avg {formatINR(v.avgPricePaise)} · value{' '}
              {formatINR(v.marketValuePaise)}
            </Text>
          </View>
        ))
      )}

      <Text style={styles.section}>Recent trades</Text>
      {trades.length === 0 ? (
        <EmptyState
          message="No trades yet."
          actionLabel="Open a stock"
          onAction={() => navigation.navigate('Watchlist')}
        />
      ) : (
        trades.map((t) => (
          <View key={t.tradeId} style={styles.item}>
            <View style={styles.itemTop}>
              <Text style={styles.symbol}>
                {t.side} {t.quantity} {t.symbol}
              </Text>
              <Text style={styles.itemSub}>@ {formatINR(t.pricePaise)}</Text>
            </View>
            <Text style={styles.itemSub}>
              Value {formatINR(t.valuePaise)}
              {t.side === 'SELL'
                ? ` · Realized ${formatSignedPaise(t.realizedPnlPaise)}`
                : ''}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  card: { padding: 16, borderRadius: 8, backgroundColor: '#F5F5F5' },
  label: { fontSize: 13, color: '#666' },
  total: { fontSize: 26, fontWeight: '700', color: '#111', marginTop: 2, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { color: '#444', fontSize: 14 },
  rowValue: { color: '#111', fontSize: 14, fontWeight: '600' },
  section: { fontSize: 13, fontWeight: '700', color: '#666', marginTop: 24, marginBottom: 8 },
  empty: { color: '#666' },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ECEFF1' },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: { fontSize: 15, fontWeight: '600', color: '#111' },
  itemPnl: { fontSize: 13, fontWeight: '600' },
  itemSub: { fontSize: 12, color: '#666', marginTop: 2 },
});
