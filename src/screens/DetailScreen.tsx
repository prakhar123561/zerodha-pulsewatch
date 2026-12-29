import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LineChart } from '../components/LineChart';
import { OrderSheet } from '../components/OrderSheet';
import { SetAlertSheet } from '../components/SetAlertSheet';
import type { WatchlistStackParams } from '../navigation/WatchlistStack';
import { INSTRUMENTS } from '../data/instruments';
import { formatSignedPaise, formatSignedPct, spokenQuote } from '../domain/format';
import { formatINR } from '../domain/money';
import { appendTick, getSeries, isUpRange, pointTimeLabel, type Range } from '../domain/series';
import { useMarket } from '../state/marketStore';
import { usePortfolio } from '../state/portfolioStore';

const RANGES: Range[] = ['1D', '1W', '1M'];
const UP = '#1B7F3B';
const DOWN = '#C62828';
const FLAT = '#757575';

export function DetailScreen({ route }: NativeStackScreenProps<WatchlistStackParams, 'Detail'>) {
  const { symbol } = route.params;
  const ins = useMemo(() => INSTRUMENTS.find((i) => i.symbol === symbol), [symbol]);
  const quote = useMarket((s) => s.quotes[symbol]);
  const ltp = quote?.ltpPaise;

  const [range, setRange] = useState<Range>('1D');
  const [live, setLive] = useState<number[] | null>(null);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);

  useEffect(() => {
    usePortfolio.getState().refresh().catch(() => {
      // Sunday: show "Couldn't load saved data".
    });
  }, []);

  // 1D starts from a generated series, then gains one point per tick (AC-3.4).
  useEffect(() => {
    if (!ins || ltp === undefined) return;
    setLive((prev) => (prev === null ? getSeries(ins, '1D', ltp) : appendTick(prev, ltp)));
  }, [ins, ltp]);

  const points = useMemo(() => {
    if (!ins || ltp === undefined) return [];
    return range === '1D' ? live ?? [] : getSeries(ins, range, ltp);
  }, [ins, ltp, range, live]);

  if (!ins) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Instrument not found.</Text>
      </View>
    );
  }
  if (!quote) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading prices…</Text>
      </View>
    );
  }

  const tone = quote.changePaise > 0 ? 'up' : quote.changePaise < 0 ? 'down' : 'flat';
  const toneColor = tone === 'up' ? UP : tone === 'down' ? DOWN : FLAT;
  const arrow = tone === 'up' ? '▲' : tone === 'down' ? '▼' : '•';

  const chartColor = isUpRange(points) ? UP : DOWN; // AC-3.3
  const low = points.length ? Math.min(...points) : quote.ltpPaise;
  const high = points.length ? Math.max(...points) : quote.ltpPaise;
  const tradable = ins.type === 'EQUITY';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View
        style={styles.header}
        accessible
        accessibilityLabel={spokenQuote(ins.name, quote.ltpPaise, quote.changePct)}
      >
        <Text style={styles.name}>{ins.name}</Text>
        <Text style={styles.ltp}>{formatINR(quote.ltpPaise)}</Text>
        <Text style={[styles.change, { color: toneColor }]}>
          {arrow} {formatSignedPaise(quote.changePaise)} ({formatSignedPct(quote.changePct)})
        </Text>
      </View>

      <View style={styles.ranges} accessibilityRole="tablist">
        {RANGES.map((r) => {
          const selected = r === range;
          return (
            <Pressable
              key={r}
              onPress={() => setRange(r)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={[styles.rangeButton, selected && styles.rangeButtonActive]}
            >
              <Text style={[styles.rangeText, selected && styles.rangeTextActive]}>{r}</Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={styles.chart}
        accessibilityLabel={`${symbol} ${range} chart, ${points.length} points, last price ${formatINR(quote.ltpPaise)}`}
      >
        <LineChart
          points={points}
          color={chartColor}
          height={220}
          readout={(i) => `${formatINR(points[i])} · ${pointTimeLabel(range, i, points.length, Date.now())}`}
        />
      </View>

      <View style={styles.stats}>
        <Stat label="Previous close" value={formatINR(quote.prevClosePaise)} />
        <Stat label="Day high" value={formatINR(quote.dayHighPaise)} />
        <Stat label="Day low" value={formatINR(quote.dayLowPaise)} />
        <Stat label={`${range} low`} value={formatINR(low)} />
        <Stat label={`${range} high`} value={formatINR(high)} />
      </View>

      <View style={styles.actions}>
        {tradable ? (
          <Pressable
            onPress={() => setTradeOpen(true)}
            accessibilityRole="button"
            style={[styles.action, styles.tradeButton]}
          >
            <Text style={styles.tradeText}>Trade</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => setAlertOpen(true)}
          accessibilityRole="button"
          style={[styles.action, styles.alertButton]}
        >
          <Text style={styles.alertText}>Set alert</Text>
        </Pressable>
      </View>

      {!tradable ? <Text style={styles.muted}>Indices cannot be traded.</Text> : null}

      {tradable ? (
        <OrderSheet symbol={symbol} visible={tradeOpen} onClose={() => setTradeOpen(false)} />
      ) : null}
      <SetAlertSheet symbol={symbol} visible={alertOpen} onClose={() => setAlertOpen(false)} />
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  muted: { color: '#666', textAlign: 'center', marginTop: 16 },
  header: { marginBottom: 16 },
  name: { fontSize: 14, color: '#666' },
  ltp: { fontSize: 32, fontWeight: '700', color: '#111', marginTop: 4 },
  change: { fontSize: 15, marginTop: 4 },
  ranges: { flexDirection: 'row', marginBottom: 12 },
  rangeButton: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
    backgroundColor: '#ECEFF1',
  },
  rangeButtonActive: { backgroundColor: '#263238' },
  rangeText: { fontWeight: '600', color: '#263238' },
  rangeTextActive: { color: '#FFFFFF' },
  chart: { marginBottom: 16 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  stat: { width: '50%', paddingHorizontal: 8, paddingVertical: 10 },
  statLabel: { fontSize: 12, color: '#666' },
  statValue: { fontSize: 16, fontWeight: '600', color: '#111', marginTop: 2 },
  actions: { flexDirection: 'row', marginTop: 16, marginHorizontal: -4 },
  action: {
    flex: 1,
    minHeight: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  tradeButton: { backgroundColor: '#263238' },
  tradeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  alertButton: { backgroundColor: '#E0F2F1' },
  alertText: { color: '#00695C', fontWeight: '700', fontSize: 16 },
});
