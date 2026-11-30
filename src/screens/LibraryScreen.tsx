import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SAMPLE_LIBRARY } from '../data/sampleLibrary';
import { playItems } from '../services/playerController';
import { useLibraryStore } from '../store/useLibraryStore';
import { TrackRow } from '../components/TrackRow';
import type { LibraryFilter } from '../navigation/types';
import { colors } from '../theme';

const FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcasts' },
  { value: 'audiobook', label: 'Audiobooks' },
];

export function LibraryScreen() {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const positions = useLibraryStore(s => s.positions);

  const items = useMemo(
    () =>
      filter === 'all'
        ? SAMPLE_LIBRARY
        : SAMPLE_LIBRARY.filter(item => item.category === filter),
    [filter],
  );

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        {FILTERS.map(f => (
          <Pressable
            key={f.value}
            onPress={() => setFilter(f.value)}
            style={[styles.chip, filter === f.value && styles.chipActive]}>
            <Text style={[styles.chipText, filter === f.value && styles.chipTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={({ item, index }) => (
          <TrackRow
            item={item}
            resumeAt={positions[item.id]}
            onPress={() => playItems(items, index)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 16,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: colors.accent,
  },
  chipText: {
    color: colors.text,
  },
  chipTextActive: {
    color: colors.background,
    fontWeight: '700',
  },
});
