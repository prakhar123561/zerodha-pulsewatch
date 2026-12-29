import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  onRetry: () => void;
  onReset: () => void;
  resetError: string | null;
};

// Shown when saved data can't be read (AC-6.4, E15). The app doesn't crash.
export function LoadErrorScreen({ onRetry, onReset, resetError }: Props) {
  const confirmReset = () =>
    Alert.alert(
      'Reset app data?',
      'This removes your watchlist, holdings, trades and alerts, and restores ₹10,00,000 virtual cash.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: onReset },
      ],
    );

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Couldn&apos;t load saved data</Text>
      <Text style={styles.body}>
        Your saved watchlist, trades and alerts could not be read. Try again, or reset the app to
        start fresh.
      </Text>

      <Pressable onPress={onRetry} accessibilityRole="button" style={styles.primary}>
        <Text style={styles.primaryText}>Try again</Text>
      </Pressable>

      <Pressable onPress={confirmReset} accessibilityRole="button" style={styles.danger}>
        <Text style={styles.dangerText}>Reset app data</Text>
      </Pressable>

      {resetError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {resetError}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#FFFFFF' },
  title: { fontSize: 20, fontWeight: '700', color: '#111', marginBottom: 12 },
  body: { fontSize: 15, color: '#444', marginBottom: 24, lineHeight: 22 },
  primary: {
    minHeight: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#263238',
    marginBottom: 12,
  },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  danger: {
    minHeight: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C62828',
  },
  dangerText: { color: '#C62828', fontWeight: '700', fontSize: 16 },
  error: { color: '#C62828', marginTop: 16 },
});
