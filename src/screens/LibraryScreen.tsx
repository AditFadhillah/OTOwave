import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { playItem } from '../services/playerController';
import { refreshMediaLibrary } from '../services/mediaLibrary';
import { useLibraryStore } from '../store/useLibraryStore';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { TrackRow } from '../components/TrackRow';
import type { RootStackParamList } from '../navigation/types';
import type { AudioLabel } from '../types/audio';
import { colors } from '../theme';

const LABELS: { value: AudioLabel | 'all'; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcasts' },
  { value: 'audiobook', label: 'Audiobooks' },
  { value: 'recording', label: 'Recordings' },
  { value: 'notification', label: 'Notifications' },
];

export function LibraryScreen() {
  const playAndOpen = usePlayAndOpen();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [scanError, setScanError] = useState<string | null>(null);
  const [label, setLabel] = useState<AudioLabel | 'all'>('all');
  const [scanning, setScanning] = useState(false);
  const positions = useLibraryStore(s => s.positions);
  const allItems = useLibraryItems();

  const items = useMemo(
    () => allItems.filter(item => label === 'all' || (item.media?.label ?? item.category) === label),
    [allItems, label],
  );

  async function refresh() {
    setScanning(true);
    setScanError(null);
    try {
      const result = await refreshMediaLibrary();
      if (result.failed || result.ambiguous) {
        Alert.alert(
          'Refresh needs attention',
          `${result.failed} file(s) could not be read; ${result.ambiguous} match(es) were ambiguous. Existing data was kept.`,
        );
      } else {
        Alert.alert('Library refreshed', 'Indexed audio was added without copying the original files.');
      }
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'Could not refresh the audio library.');
    } finally {
      setScanning(false);
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal style={styles.labelScroll} contentContainerStyle={styles.labelFilters} showsHorizontalScrollIndicator={false}>
        {LABELS.map(option => (
          <Pressable
            key={option.value}
            onPress={() => setLabel(option.value)}
            style={[styles.chip, label === option.value && styles.chipActive]}
            accessibilityRole="button">
            <Text style={[styles.chipText, label === option.value && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Pressable
        onPress={refresh}
        disabled={scanning}
        style={[styles.addButton, scanning && styles.addButtonDisabled]}
        accessibilityRole="button"
        accessibilityLabel="Refresh phone audio">
        <Text style={styles.addButtonText}>{scanning ? 'Scanning audio (this may take a while)…' : 'Refresh phone audio'}</Text>
      </Pressable>
      {scanError ? <Text style={styles.error}>{scanError}</Text> : null}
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
            {label === 'all' ? 'No audio yet. Tap "Refresh phone audio" to scan indexed files.' : 'No audio found for this type.'}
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
  labelScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 8,
  },
  labelFilters: {
    paddingHorizontal: 16,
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
