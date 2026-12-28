import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { validateAlert, type Condition } from '../domain/alerts';
import { formatINR, parseRupees } from '../domain/money';
import { useAlerts } from '../state/alertStore';
import { useMarket } from '../state/marketStore';

type Props = { symbol: string; visible: boolean; onClose: () => void };

export function SetAlertSheet({ symbol, visible, onClose }: Props) {
  const ltp = useMarket((s) => s.quotes[symbol]?.ltpPaise);
  const activeCount = useAlerts((s) => s.alerts.filter((a) => a.status === 'ACTIVE').length);
  const create = useAlerts((s) => s.create);

  const [condition, setCondition] = useState<Condition>('ABOVE');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setCondition('ABOVE');
      setText('');
      setError(null);
      setSaved(null);
    }
  }, [visible]);

  const target = parseRupees(text);

  // Same rules as the store: target above zero, at most 20 active, and on the right side of the price.
  const preview =
    text.trim() === ''
      ? null
      : target === null
        ? 'Enter a price such as 1600 or 1599.50'
        : ltp === undefined
          ? 'Price not available yet'
          : validateAlert(condition, target, ltp, activeCount);

  const message = error ?? preview;
  const canSave =
    target !== null && ltp !== undefined && preview === null && !submitting && saved === null;

  const onSave = async () => {
    if (!canSave || target === null || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const err = await create(symbol, condition, target);
      if (err) {
        setError(err);
      } else {
        setSaved(
          `Alert set: ${symbol} ${condition === 'ABOVE' ? 'above' : 'below'} ${formatINR(target)}`,
        );
      }
    } catch {
      setError('Could not save the alert. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const changeCondition = (c: Condition) => {
    setCondition(c);
    setError(null);
    setSaved(null);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Alert for {symbol}</Text>
          <Text style={styles.info}>
            Last price {ltp !== undefined ? formatINR(ltp) : '—'}
          </Text>

          <View style={styles.row}>
            <ToggleButton
              label="Above"
              selected={condition === 'ABOVE'}
              onPress={() => changeCondition('ABOVE')}
            />
            <ToggleButton
              label="Below"
              selected={condition === 'BELOW'}
              onPress={() => changeCondition('BELOW')}
            />
          </View>

          <Text style={styles.label}>Target price (₹)</Text>
          <TextInput
            value={text}
            onChangeText={(t) => {
              setText(t);
              setError(null);
              setSaved(null);
            }}
            keyboardType="decimal-pad"
            placeholder="e.g. 1600"
            placeholderTextColor="#888"
            style={styles.input}
            accessibilityLabel="Target price"
          />

          {message ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {message}
            </Text>
          ) : null}
          {saved ? (
            <Text style={styles.success} accessibilityLiveRegion="polite">
              {saved}
            </Text>
          ) : null}

          <Pressable
            onPress={onSave}
            disabled={!canSave}
            accessibilityRole="button"
            style={[styles.save, !canSave && styles.disabled]}
          >
            <Text style={styles.saveText}>{submitting ? 'Saving…' : 'Save alert'}</Text>
          </Pressable>

          <Pressable onPress={onClose} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>{saved ? 'Done' : 'Cancel'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ToggleButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={[styles.toggle, selected && styles.toggleSelected]}
    >
      <Text style={[styles.toggleText, selected && styles.toggleTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    paddingBottom: 32,
  },
  title: { fontSize: 18, fontWeight: '700' },
  info: { fontSize: 13, color: '#444', marginTop: 4, marginBottom: 12 },
  row: { flexDirection: 'row', marginBottom: 12 },
  toggle: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
    backgroundColor: '#ECEFF1',
  },
  toggleSelected: { backgroundColor: '#263238' },
  toggleText: { fontWeight: '600', color: '#263238' },
  toggleTextSelected: { color: '#FFFFFF' },
  label: { fontSize: 13, color: '#666', marginBottom: 4 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CFD8DC',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#111',
  },
  error: { color: '#C62828', marginTop: 10 },
  success: { color: '#1B7F3B', marginTop: 10, fontWeight: '600' },
  save: {
    minHeight: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#00695C',
    marginTop: 16,
  },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.4 },
  close: { minHeight: 48, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  closeText: { color: '#263238', fontWeight: '600' },
});
