import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { message: string; actionLabel: string; onAction: () => void };

// AC-6.3: every empty list shows a short message and one action.
export function EmptyState({ message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.message}>{message}</Text>
      <Pressable onPress={onAction} accessibilityRole="button" style={styles.button}>
        <Text style={styles.buttonText}>{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 48 },
  message: { color: '#444', fontSize: 15, marginBottom: 16, textAlign: 'center' },
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#E0F2F1',
  },
  buttonText: { color: '#00695C', fontWeight: '700', fontSize: 15 },
});
