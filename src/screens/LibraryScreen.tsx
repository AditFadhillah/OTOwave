import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { playItem } from '../services/playerController';
import { pickLocalAudio } from '../services/localImport';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { TrackRow } from '../components/TrackRow';
import type { LibraryFilter, RootStackParamList } from '../navigation/types';
import type { AudioCategory } from '../types/audio';
import { colors } from '../theme';

const FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcasts' },
  { value: 'audiobook', label: 'Audiobooks' },
];

const IMPORT_CATEGORIES: { value: AudioCategory; label: string }[] = [
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcast' },
  { value: 'audiobook', label: 'Audiobook' },
];

export function LibraryScreen() {
  const playAndOpen = usePlayAndOpen();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const positions = useLibraryStore(s => s.positions);
  const addUserItems = useUserLibraryStore(s => s.addItems);
  const allItems = useLibraryItems();

  const items = useMemo(
    () =>
      filter === 'all'
        ? allItems
        : allItems.filter(item => item.category === filter),
    [allItems, filter],
  );

  async function importFile(category: AudioCategory) {
    setImporting(true);
    setImportError(null);
    try {
      const added = await pickLocalAudio(category);
      if (added && added.length > 0) {
        addUserItems(added);
      }
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Could not import the file.');
    } finally {
      setImporting(false);
    }
  }

  function handleAddFile() {
    Alert.alert('What kind of audio is this?', undefined, [
      ...IMPORT_CATEGORIES.map(c => ({ text: c.label, onPress: () => importFile(c.value) })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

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
      <Pressable
        onPress={handleAddFile}
        disabled={importing}
        style={[styles.addButton, importing && styles.addButtonDisabled]}>
        <Text style={styles.addButtonText}>
          {importing ? 'Importing…' : 'Add audio file from device'}
        </Text>
      </Pressable>
      {importError ? <Text style={styles.error}>{importError}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TrackRow
            item={item}
            resumeAt={positions[item.id]}
            onPress={() => playAndOpen(() => playItem(item))}
            onEdit={() => navigation.navigate('EditItem', { id: item.id })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No audio yet. Tap "Add audio file from device" to import a file.
          </Text>
        }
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
  addButton: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonText: {
    color: colors.accent,
    fontWeight: '600',
  },
  error: {
    color: colors.textMuted,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  empty: {
    color: colors.textMuted,
    padding: 16,
  },
});
