import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AlertBanner } from './src/components/AlertBanner';
import { getDb, resetDb } from './src/data/db';
import { AlertsScreen } from './src/screens/AlertsScreen';
import { LoadErrorScreen } from './src/screens/LoadErrorScreen';
import { PortfolioScreen } from './src/screens/PortfolioScreen';
import { WatchlistStack } from './src/navigation/WatchlistStack';
import { loadAlerts, useAlerts } from './src/state/alertStore';
import { usePortfolio } from './src/state/portfolioStore';
import { useWatchlist } from './src/state/watchlistStore';
import { startMarket } from './src/ticks/startMarket';

const Tab = createBottomTabNavigator();

type Status = 'loading' | 'ready' | 'error';

export default function App() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);
  const [resetError, setResetError] = useState<string | null>(null);
  const unseen = useAlerts((s) => s.unseenTriggered);

  // Loads everything from the database, then starts the market.
  // Any failure shows the recovery screen instead of crashing (E15).
  useEffect(() => {
    let cancelled = false;
    let stopMarket: (() => void) | undefined;
    setStatus('loading');

    (async () => {
      try {
        await getDb();
        await Promise.all([
          loadAlerts(),
          useWatchlist.getState().load(),
          usePortfolio.getState().refresh(),
        ]);
        const stop = await startMarket();
        if (cancelled) {
          stop();
          return;
        }
        stopMarket = stop;
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      stopMarket?.();
    };
  }, [attempt]);

  const onReset = async () => {
    setResetError(null);
    try {
      await resetDb();
      setAttempt((a) => a + 1);
    } catch {
      setResetError('Reset failed. Close the app and try again.');
    }
  };

  return (
    <SafeAreaProvider>
      {status === 'loading' ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
      ) : status === 'error' ? (
        <LoadErrorScreen
          onRetry={() => setAttempt((a) => a + 1)}
          onReset={onReset}
          resetError={resetError}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <NavigationContainer>
            <Tab.Navigator screenOptions={{ headerShown: false }}>
              <Tab.Screen name="Watchlist" component={WatchlistStack} />
              <Tab.Screen name="Portfolio" component={PortfolioScreen} />
              <Tab.Screen
                name="Alerts"
                component={AlertsScreen}
                options={{ tabBarBadge: unseen > 0 ? unseen : undefined }}
              />
            </Tab.Navigator>
          </NavigationContainer>
          <AlertBanner />
        </View>
      )}
    </SafeAreaProvider>
  );
}
