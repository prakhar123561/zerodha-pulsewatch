import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getDb } from '../data/db';
import { executeTrade, TradeError } from '../domain/executeTrade';
import { formatINR } from '../domain/money';
import { parseQuantity, QTY_RULE, validateOrder, type Side } from '../domain/orders';
import { useMarket } from '../state/marketStore';
import { usePortfolio } from '../state/portfolioStore';

type Props = { symbol: string; visible: boolean; onClose: () => void };

export function OrderSheet({ symbol, visible, onClose }: Props) {
  const quote = useMarket((s) => s.quotes[symbol]);
  const ltp = quote?.ltpPaise;
  const cash = usePortfolio((s) => s.cashPaise);
  const held = usePortfolio((s) => s.holdings.find((h) => h.symbol === symbol)?.quantity ?? 0);

  const [side, setSide] = useState<Side>('BUY');
  const [qtyText, setQtyText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setSide('BUY');
      setQtyText('');
      setError(null);
      setDone(null);
    }
  }, [visible]);

  // Sell is only available when the user holds shares (E4).
  useEffect(() => {
    if (held === 0) setSide('BUY');
  }, [held]);

  const parsed = parseQuantity(qtyText);
  const orderError =
    parsed.ok && ltp !== undefined
      ? validateOrder({
          symbol,
          side,
          qty: parsed.qty,
          pricePaise: ltp,
          cashPaise: cash,
          heldQty: held,
          isIndex: false,
        })
      : null;

  // Only show a validation message once the user has typed something (E1, E2, E5).
  const validation =
    qtyText.trim() === '' ? QTY_RULE : !parsed.ok ? parsed.error : orderError;
  const message = error ?? validation;

  const estimate = parsed.ok && ltp !== undefined ? parsed.qty * ltp : 0;
  const canSubmit =
    parsed.ok && ltp !== undefined && orderError === null && !submitting && done === null;

  const onConfirm = async () => {
    if (!parsed.ok || submitting) return; // E6: a second tap does nothing while running
    // Read the price at the moment of confirmation.
    const price = useMarket.getState().quotes[symbol]?.ltpPaise;
    if (price === undefined) {
      setError('Price not available yet');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const db = await getDb();
      await executeTrade(db, {
        symbol,
        side,
        qty: parsed.qty,
        pricePaise: price,
        isIndex: false,
      });
      await usePortfolio.getState().refresh();
      setDone(`${side === 'BUY' ? 'Bought' : 'Sold'} ${parsed.qty} ${symbol} at ${formatINR(price)}`);
      setQtyText('');
    } catch (e) {
      setError(
        e instanceof TradeError
          ? e.message
          : 'The trade could not be completed. Nothing was changed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{symbol}</Text>

          <View style={styles.sideRow}>
            <SideButton label="Buy" selected={side === 'BUY'} onPress={() => setSide('BUY')} />
            <SideButton
              label="Sell"
              selected={side === 'SELL'}
              disabled={held === 0}
              onPress={() => setSide('SELL')}
            />
          </View>

          <Text style={styles.label}>Quantity</Text>
          <TextInput
            value={qtyText}
            onChangeText={(t) => {
              setQtyText(t);
              setError(null);
              setDone(null);
            }}
            keyboardType="number-pad"
            placeholder="e.g. 10"
            placeholderTextColor="#888"
            style={styles.input}
            accessibilityLabel="Quantity"
          />

          <Text style={styles.info}>
            Last price {ltp !== undefined ? formatINR(ltp) : '—'} · Estimated value{' '}
            {formatINR(estimate)}
          </Text>
          <Text style={styles.info}>
            Available cash {formatINR(cash)} · You hold {held} {held === 1 ? 'share' : 'shares'}
          </Text>

          {message ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {message}
            </Text>
          ) : null}
          {done ? (
            <Text style={styles.success} accessibilityLiveRegion="polite">
              {done}
            </Text>
          ) : null}

          <Pressable
            onPress={onConfirm}
            disabled={!canSubmit}
            accessibilityRole="button"
            style={[
              styles.confirm,
              side === 'SELL' ? styles.confirmSell : styles.confirmBuy,
              !canSubmit && styles.disabled,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.confirmText}>
                {side === 'BUY' ? 'Confirm buy' : 'Confirm sell'}
              </Text>
            )}
          </Pressable>

          <Pressable onPress={onClose} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>{done ? 'Done' : 'Cancel'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function SideButton({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="tab"
      accessibilityState={{ selected, disabled: !!disabled }}
      style={[styles.sideButton, selected && styles.sideSelected, disabled && styles.disabled]}
    >
      <Text style={[styles.sideText, selected && styles.sideTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, paddingBottom: 32 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  sideRow: { flexDirection: 'row', marginBottom: 12 },
  sideButton: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
    backgroundColor: '#ECEFF1',
  },
  sideSelected: { backgroundColor: '#263238' },
  sideText: { fontWeight: '600', color: '#263238' },
  sideTextSelected: { color: '#FFFFFF' },
  label: { fontSize: 13, color: '#666', marginBottom: 4 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CFD8DC',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#111',
    marginBottom: 8,
  },
  info: { fontSize: 13, color: '#444', marginTop: 4 },
  error: { color: '#C62828', marginTop: 10 },
  success: { color: '#1B7F3B', marginTop: 10, fontWeight: '600' },
  confirm: {
    minHeight: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  confirmBuy: { backgroundColor: '#1B7F3B' },
  confirmSell: { backgroundColor: '#C62828' },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.4 },
  close: { minHeight: 48, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  closeText: { color: '#263238', fontWeight: '600' },
});
