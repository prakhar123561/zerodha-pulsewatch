import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlerts } from '../state/alertStore';

// Shows "INFY crossed above ₹1,600.00" for 4 seconds (AC-5.4). Sits above the tabs.
export function AlertBanner() {
  const banner = useAlerts((s) => s.banner);
  const insets = useSafeAreaInsets();
  if (!banner) return null;

  return (
    <View
      style={[styles.banner, { top: insets.top + 8 }]}
      accessibilityLiveRegion="assertive"
      pointerEvents="none"
    >
      <Text style={styles.text}>{banner}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#263238',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
    elevation: 6,
  },
  text: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
