import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatSignedPaise, formatSignedPct, spokenQuote } from '../domain/format';
import { formatINR } from '../domain/money';
import { useMarket } from '../state/marketStore';

const COLORS = { up: '#1B7F3B', down: '#C62828', flat: '#757575' } as const;
const ARROWS = { up: '▲', down: '▼', flat: '•' } as const;

type Props = { symbol: string; name: string };

// Each row subscribes only to its own symbol, and memo stops re-renders
// from parent updates. A tick re-renders only the rows whose price changed.
export const PriceRow = memo(function PriceRow({ symbol, name }: Props) {
  const quote = useMarket((s) => s.quotes[symbol]);
  const ltp = quote?.ltpPaise;
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const lastLtp = useRef<number | null>(null);

  useEffect(() => {
    if (ltp === undefined) return;
    const prev = lastLtp.current;
    lastLtp.current = ltp;
    if (prev === null || prev === ltp) return;
    setFlash(ltp > prev ? 'up' : 'down');
    const timer = setTimeout(() => setFlash(null), 400); // AC-2.3
    return () => clearTimeout(timer);
  }, [ltp]);

  if (!quote) {
    // Skeleton until the first tick arrives.
    return (
      <View style={styles.row}>
        <View style={styles.skeleton} />
      </View>
    );
  }

  const tone = quote.changePaise > 0 ? 'up' : quote.changePaise < 0 ? 'down' : 'flat';

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={spokenQuote(name, quote.ltpPaise, quote.changePct)}
    >
      <View style={styles.left}>
        <Text style={styles.symbol}>{symbol}</Text>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
      </View>
      <View
        style={[
          styles.right,
          flash === 'up' && styles.flashUp,
          flash === 'down' && styles.flashDown,
        ]}
      >
        <Text style={styles.ltp}>{formatINR(quote.ltpPaise)}</Text>
        {/* Colour is never the only cue: the arrow and the sign show the direction too. */}
        <Text style={[styles.change, { color: COLORS[tone] }]}>
          {ARROWS[tone]} {formatSignedPaise(quote.changePaise)} ({formatSignedPct(quote.changePct)})
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  left: { flexShrink: 1, marginRight: 12 },
  symbol: { fontSize: 16, fontWeight: '600', color: '#111' },
  name: { fontSize: 12, color: '#666' },
  right: { alignItems: 'flex-end', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  flashUp: { backgroundColor: '#E8F5E9' },
  flashDown: { backgroundColor: '#FFEBEE' },
  ltp: { fontSize: 16, fontWeight: '600', color: '#111' },
  change: { fontSize: 12, marginTop: 2 },
  skeleton: { height: 14, width: 140, borderRadius: 4, backgroundColor: '#EEEEEE' },
});
