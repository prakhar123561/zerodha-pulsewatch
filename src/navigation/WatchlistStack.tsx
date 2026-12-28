import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DetailScreen } from '../screens/DetailScreen';
import { WatchlistScreen } from '../screens/WatchlistScreen';

export type WatchlistStackParams = {
  Watchlist: undefined;
  Detail: { symbol: string };
};

const Stack = createNativeStackNavigator<WatchlistStackParams>();

export function WatchlistStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Watchlist" component={WatchlistScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Detail"
        component={DetailScreen}
        options={({ route }) => ({ title: route.params.symbol })}
      />
    </Stack.Navigator>
  );
}
