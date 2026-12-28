import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Alert } from '../domain/alerts';
import { formatINR } from '../domain/money';
import { EmptyState } from '../components/EmptyState';
import { useAlerts } from '../state/alertStore';

export function AlertsScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void };
}) {
  const insets = useSafeAreaInsets();
  const alerts = useAlerts((s) => s.alerts);
  const unseen = useAlerts((s) => s.unseenTriggered);
  const markAllSeen = useAlerts((s) => s.markAllSeen);
  const remove = useAlerts((s) => s.remove);

  // Clears the badge when the tab is open, including alerts that trigger while it is showing.
  // markAllSeen sets the count to 0, so this runs once per new trigger and does not loop.
  useEffect(() => {
    if (unseen > 0) markAllSeen();
  }, [unseen, markAllSeen]);

  const active = alerts.filter((a) => a.status === 'ACTIVE');
  const triggered = alerts.filter((a) => a.status === 'TRIGGERED');

  return (
    <ScrollView
      style={[styles.screen, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Alerts</Text>
      {alerts.length === 0 ? (
        <EmptyState
          message="No alerts yet. Open a stock and set one."
          actionLabel="Go to Watchlist"
          onAction={() => navigation.navigate('Watchlist')}
        />
      ) : null}
      <Section title="Active" items={active} onDelete={remove} />
      <Section title="Triggered" items={triggered} onDelete={remove} />
    </ScrollView>
  );
}

function Section({
  title,
  items,
  onDelete,
}: {
  title: string;
  items: Alert[];
  onDelete: (alertId: string) => Promise<void>;
}) {
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((a) => (
        <View key={a.alertId} style={styles.card}>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>
              {a.symbol} {a.condition === 'ABOVE' ? 'above' : 'below'} {formatINR(a.targetPaise)}
            </Text>
            {a.status === 'TRIGGERED' && a.triggeredPricePaise !== null ? (
              <Text style={styles.cardSub}>Triggered at {formatINR(a.triggeredPricePaise)}</Text>
            ) : null}
          </View>
          <Pressable
            onPress={() => onDelete(a.alertId)}
            accessibilityRole="button"
            accessibilityLabel={`Delete alert for ${a.symbol}`}
            style={styles.delete}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  empty: { color: '#666', marginTop: 24 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#666', marginBottom: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginBottom: 8,
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#111' },
  cardSub: { fontSize: 12, color: '#666', marginTop: 2 },
  delete: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center' },
  deleteText: { color: '#C62828', fontWeight: '600' },
});
