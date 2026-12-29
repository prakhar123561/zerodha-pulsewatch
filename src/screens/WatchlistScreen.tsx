import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../components/EmptyState';
import { PriceRow } from '../components/PriceRow';
import { INSTRUMENTS, type Instrument } from '../data/instruments';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { noResultsMessage, searchInstruments } from '../domain/search';
import type { WatchlistStackParams } from '../navigation/WatchlistStack';
import { useWatchlist } from '../state/watchlistStore';
import { refreshTicks, setStressMode } from '../ticks/startMarket';

const BY_SYMBOL = new Map<string, Instrument>(INSTRUMENTS.map((i) => [i.symbol, i] as const));

export function WatchlistScreen({
  navigation,
}: NativeStackScreenProps<WatchlistStackParams, 'Watchlist'>) {
  const insets = useSafeAreaInsets();
  const lists = useWatchlist((s) => s.lists);
  const activeListId = useWatchlist((s) => s.activeListId);
  const symbols = useWatchlist((s) => s.symbols);
  const pendingUndo = useWatchlist((s) => s.pendingUndo);
  const load = useWatchlist((s) => s.load);
  const switchList = useWatchlist((s) => s.switchList);
  const createList = useWatchlist((s) => s.createList);
  const deleteList = useWatchlist((s) => s.deleteList);
  const add = useWatchlist((s) => s.add);
  const remove = useWatchlist((s) => s.remove);
  const undoRemove = useWatchlist((s) => s.undoRemove);

  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stress, setStress] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const searchRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const debounced = useDebouncedValue(query, 250); // AC-1.1: 250 ms debounce

  const searching = query.trim() !== '';
  const results = useMemo(() => searchInstruments(INSTRUMENTS, debounced), [debounced]);
  const watched = useMemo(() => new Set(symbols), [symbols]);
  const items = useMemo(
    () => symbols.map((s) => BY_SYMBOL.get(s)).filter((i): i is Instrument => i !== undefined),
    [symbols],
  );
  const activeName = lists.find((l) => l.id === activeListId)?.name ?? 'Watchlist';

  useEffect(() => {
    load().catch(() => {
      // Sunday: show "Couldn't load saved data".
    });
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refreshTicks();
    setRefreshing(false);
  }, []);

  const onAdd = useCallback(
    async (symbol: string) => {
      const error = await add(symbol);
      setNotice(error);
    },
    [add],
  );

  const onSwitch = (id: number) => {
    setNotice(null);
    setQuery(''); // leave search mode when switching lists
    switchList(id).catch(() => setNotice('Could not open that list'));
  };

  const onCreate = async () => {
    const error = await createList(newName);
    setNotice(error);
    if (!error) {
      setNewName('');
      setCreating(false);
    }
  };

  const onDelete = () => {
    if (activeListId === null) return;
    Alert.alert(
      `Delete "${activeName}"?`,
      'Its symbols will be removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteList(activeListId).catch(() => setNotice('Could not delete the list'));
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>PulseWatch</Text>
        <Pressable
          onLongPress={() => {
            const next = !stress;
            setStress(next);
            setStressMode(next);
          }}
          delayLongPress={500}
          accessibilityRole="switch"
          accessibilityState={{ checked: stress }}
          accessibilityLabel="Stress mode, long press to toggle"
        >
          <Text style={styles.simulated}>{stress ? 'SIMULATED · STRESS' : 'SIMULATED'}</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled"
      >
        {lists.map((l) => {
          const selected = l.id === activeListId;
          return (
            <Pressable
              key={l.id}
              onPress={() => onSwitch(l.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipActive]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextActive]}>{l.name}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => {
            setCreating((c) => !c);
            setNotice(null);
          }}
          accessibilityRole="button"
          accessibilityLabel="New watchlist"
          style={styles.chip}
        >
          <Text style={styles.chipText}>+ New</Text>
        </Pressable>
      </ScrollView>

      {creating ? (
        <View style={styles.createRow}>
          <TextInput
            value={newName}
            onChangeText={(t) => {
              setNewName(t);
              setNotice(null);
            }}
            onSubmitEditing={onCreate}
            placeholder="Watchlist name"
            placeholderTextColor="#888"
            maxLength={24}
            returnKeyType="done"
            style={styles.createInput}
            accessibilityLabel="New watchlist name"
          />
          <Pressable onPress={onCreate} accessibilityRole="button" style={styles.createButton}>
            <Text style={styles.addText}>Create</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.searchBox}>
        <TextInput
          ref={searchRef}
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            setNotice(null);
          }}
          placeholder="Search symbol or name"
          placeholderTextColor="#888"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.input}
          accessibilityLabel="Search instruments"
        />
      </View>

      {notice ? (
        <Text style={styles.notice} accessibilityLiveRegion="polite">
          {notice}
        </Text>
      ) : null}

      {searching ? (
        <FlatList
          data={results}
          keyExtractor={(i) => i.symbol}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            debounced.trim() !== '' ? (
              <Text style={styles.empty}>{noResultsMessage(debounced)}</Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <SearchRow instrument={item} watched={watched.has(item.symbol)} onAdd={onAdd} />
          )}
        />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(i) => i.symbol}
          keyboardShouldPersistTaps="handled"
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListEmptyComponent={
            <EmptyState
              message="This watchlist is empty."
              actionLabel="Search stocks"
              onAction={() => searchRef.current?.focus()}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('Detail', { symbol: item.symbol })}
              onLongPress={() => remove(item.symbol)}
              delayLongPress={500}
              accessibilityActions={[{ name: 'remove', label: `Remove ${item.symbol}` }]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'remove') remove(item.symbol);
              }}
            >
              <PriceRow symbol={item.symbol} name={item.name} />
            </Pressable>
          )}
        />
      )}

      {lists.length > 1 && !searching ? (
        <View style={styles.listActions}>
          <Pressable onPress={onDelete} accessibilityRole="button" style={styles.deleteList}>
            <Text style={styles.deleteListText}>Delete &quot;{activeName}&quot;</Text>
          </Pressable>
        </View>
      ) : null}

      {pendingUndo ? (
        <View style={styles.snackbar} accessibilityLiveRegion="polite">
          <Text style={styles.snackText}>{pendingUndo} removed</Text>
          <Pressable onPress={undoRemove} accessibilityRole="button" style={styles.undo}>
            <Text style={styles.undoText}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function SearchRow({
  instrument,
  watched,
  onAdd,
}: {
  instrument: Instrument;
  watched: boolean;
  onAdd: (symbol: string) => void;
}) {
  return (
    <View style={styles.searchRow}>
      <View style={styles.searchText}>
        <Text style={styles.symbol}>{instrument.symbol}</Text>
        <Text style={styles.name}>{instrument.name}</Text>
      </View>
      {watched ? (
        <Text style={styles.added}>In this list</Text>
      ) : (
        <Pressable
          onPress={() => onAdd(instrument.symbol)}
          accessibilityRole="button"
          accessibilityLabel={`Add ${instrument.symbol} to watchlist`}
          style={styles.addButton}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { fontSize: 20, fontWeight: '700' },
  simulated: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A6D00',
    backgroundColor: '#FFF4CC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  chipsScroll: { flexGrow: 0 },
  chips: { paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center' },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#ECEFF1',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#263238' },
  chipText: { fontWeight: '600', color: '#263238' },
  chipTextActive: { color: '#FFFFFF' },
  createRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center' },
  createInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#CFD8DC',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111',
  },
  createButton: {
    minHeight: 44,
    minWidth: 72,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#E0F2F1',
  },
  searchBox: { paddingHorizontal: 16, paddingBottom: 8 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CFD8DC',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#111',
  },
  notice: { color: '#C62828', paddingHorizontal: 16, paddingBottom: 8 },
  empty: { textAlign: 'center', color: '#666', marginTop: 48, paddingHorizontal: 16 },
  listActions: { alignItems: 'center', paddingVertical: 4 },
  deleteList: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12 },
  deleteListText: { color: '#C62828', fontWeight: '600' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchText: { flex: 1 },
  symbol: { fontSize: 16, fontWeight: '600', color: '#111' },
  name: { fontSize: 12, color: '#666' },
  added: { color: '#666', fontSize: 13 },
  addButton: {
    minHeight: 48,
    minWidth: 64,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 12,
  },
  addText: { color: '#00695C', fontWeight: '700' },
  snackbar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#263238',
    borderRadius: 8,
    paddingLeft: 16,
    paddingRight: 4,
    minHeight: 48,
  },
  snackText: { color: '#FFFFFF', fontSize: 14 },
  undo: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  undoText: { color: '#80CBC4', fontWeight: '700' },
});
