import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playItem } from '../services/playerController';
import { useLibraryStore } from '../store/useLibraryStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { TrackRow } from '../components/TrackRow';
import { CloseIcon, MoreIcon, SearchIcon } from '../components/icons';
import type { RootStackParamList } from '../navigation/types';
import { AUDIO_CATEGORY_OPTIONS, type AudioCategory, type AudioLabel } from '../types/audio';
import { colors } from '../theme';
import { sortLibrary, type LibrarySort } from '../utils/sortLibrary';

const LABELS: { value: AudioLabel | 'all'; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcasts' },
  { value: 'audiobook', label: 'Audiobooks' },
  { value: 'recording', label: 'Recordings' },
  { value: 'notification', label: 'Notifications' },
];

const SORT_OPTIONS: { value: LibrarySort; label: string }[] = [
  { value: 'original', label: 'Default order' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'recent', label: 'Recently changed or downloaded' },
  { value: 'artist', label: 'Artist / author A–Z' },
  { value: 'duration', label: 'Length (shortest first)' },
];

function sortHeader(onPress: () => void) {
  return () => (
    <Pressable onPress={onPress} style={styles.headerButton}
      accessibilityRole="button" accessibilityLabel="Sort library">
      <MoreIcon color={colors.text} />
    </Pressable>
  );
}

export function LibraryScreen() {
  const playAndOpen = usePlayAndOpen();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState<AudioLabel | 'all'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<LibrarySort>('original');
  const [sortOpen, setSortOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [selectionMenu, setSelectionMenu] = useState<'category' | 'playlist' | null>(null);
  const positions = useLibraryStore(s => s.positions);
  const updateCategories = useUserLibraryStore(s => s.updateCategories);
  const playlists = usePlaylistStore(s => s.playlists);
  const addItems = usePlaylistStore(s => s.addItems);
  const libraryItems = useUserLibraryStore(s => s.items);
  const allItems = useMemo(() => libraryItems.filter(item => !item.missing), [libraryItems]);
  const selectionMode = selectedIds.size > 0;

  const items = useMemo(
    () => {
      const search = query.trim().toLocaleLowerCase();
      return sortLibrary(allItems.filter(item =>
        (label === 'all' || item.category === label) &&
        (!search || [item.title, item.artist, item.album].some(value => value?.toLocaleLowerCase().includes(search))),
      ), sort);
    },
    [allItems, label, sort, query],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: sortHeader(() => setSortOpen(true)),
    });
  }, [navigation]);

  useEffect(() => {
    const availableIds = new Set(allItems.map(item => item.id));
    setSelectedIds(current => {
      const available = new Set([...current].filter(id => availableIds.has(id)));
      return available.size === current.size ? current : available;
    });
  }, [allItems]);

  useEffect(() => {
    if (selectedIds.size === 0) {
      setSelectionMenu(null);
    }
  }, [selectedIds.size]);

  function toggleSelected(id: string) {
    setSelectedIds(current => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function applyCategory(category: AudioCategory) {
    updateCategories([...selectedIds], category);
    setSelectedIds(new Set());
    setSelectionMenu(null);
  }

  function addToPlaylist(playlistId: string) {
    const availableIds = new Set(useUserLibraryStore.getState().items.filter(item => !item.missing).map(item => item.id));
    const ids = [...selectedIds].filter(id => availableIds.has(id));
    if (ids.length === 0 || ids.length !== selectedIds.size) {
      setSelectedIds(new Set(ids));
      setSelectionMenu(null);
      Alert.alert('Library changed', 'Some selected tracks are no longer available. Review your selection and try again.');
      return;
    }
    if (!addItems(playlistId, ids)) {
      setSelectionMenu(null);
      Alert.alert('Playlist unavailable', 'This playlist no longer exists. Choose another playlist.');
      return;
    }
    setSelectedIds(new Set());
    setSelectionMenu(null);
    Alert.alert('Added to playlist', 'The selected tracks are in the playlist.');
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {searchOpen ? (
          <View style={styles.searchField}>
            <SearchIcon color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search library"
              autoFocus
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Close library search"
              onPress={() => { setQuery(''); setSearchOpen(false); Keyboard.dismiss(); }}>
              <CloseIcon color={colors.textMuted} />
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.searchButton} onPress={() => setSearchOpen(true)}
            accessibilityRole="button" accessibilityLabel="Open library search">
            <SearchIcon color={colors.text} />
          </Pressable>
        )}
        <ScrollView horizontal style={styles.labelScroll} contentContainerStyle={styles.labelFilters} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
      </View>
      {selectionMode ? (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionCount}>{`${selectedIds.size} selected`}</Text>
          <Pressable onPress={() => setSelectedIds(current => new Set([...current, ...items.map(item => item.id)]))} accessibilityRole="button">
            <Text style={styles.selectionAction}>Select visible</Text>
          </Pressable>
          <Pressable onPress={() => setSelectionMenu('category')} accessibilityRole="button">
            <Text style={styles.selectionAction}>Category</Text>
          </Pressable>
          <Pressable onPress={() => setSelectionMenu('playlist')} accessibilityRole="button">
            <Text style={styles.selectionAction}>Add to playlist</Text>
          </Pressable>
          <Pressable onPress={() => setSelectedIds(new Set())} accessibilityRole="button">
            <Text style={styles.selectionAction}>Cancel</Text>
          </Pressable>
        </View>
      ) : null}
      <FlatList
        data={items}
        keyboardShouldPersistTaps="handled"
        extraData={selectedIds}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TrackRow
            item={item}
            resumeAt={positions[item.id]}
            onPress={() => selectionMode ? toggleSelected(item.id) : playAndOpen(() => playItem(item))}
            onLongPress={() => setSelectedIds(current => new Set([...current, item.id]))}
            selectionMode={selectionMode}
            selected={selectedIds.has(item.id)}
            onEdit={() => navigation.navigate('EditItem', { id: item.id })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {query.trim() ? 'No audio matches your search.' : label === 'all' ? 'No audio yet. Use Home options to refresh phone audio.' : 'No audio found for this type.'}
          </Text>
        }
      />
      <Modal visible={sortOpen} transparent animationType="slide" onRequestClose={() => setSortOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSortOpen(false)} accessibilityLabel="Close sort options" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Text style={styles.sheetHeading}>Sort library</Text>
          {SORT_OPTIONS.map(option => (
            <Pressable key={option.value} style={styles.categoryOption}
              onPress={() => { setSort(option.value); setSortOpen(false); }}
              accessibilityRole="radio" accessibilityState={{ selected: sort === option.value }}>
              <Text style={[styles.categoryText, sort === option.value && styles.sortSelected]}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
      <Modal visible={selectionMenu !== null && selectionMode} transparent animationType="slide" onRequestClose={() => setSelectionMenu(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelectionMenu(null)} accessibilityLabel="Close selection options" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Text style={styles.sheetHeading}>
            {selectionMenu === 'playlist' ? `Add ${selectedIds.size} track(s) to playlist` : `Change category for ${selectedIds.size} track(s)`}
          </Text>
          <ScrollView>
            {selectionMenu === 'playlist' ? (
              playlists.length ? playlists.map(playlist => (
                <Pressable
                  key={playlist.id}
                  style={styles.categoryOption}
                  onPress={() => addToPlaylist(playlist.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add selected tracks to ${playlist.name}`}>
                  <Text style={styles.categoryText}>{playlist.name}</Text>
                </Pressable>
              )) : <Text style={styles.sheetEmpty}>No playlists yet. Create one in the Playlists tab.</Text>
            ) : AUDIO_CATEGORY_OPTIONS.map(option => (
                <Pressable
                  key={option.value}
                  style={styles.categoryOption}
                  onPress={() => applyCategory(option.value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Set category to ${option.label}`}>
                  <Text style={styles.categoryText}>{option.label}</Text>
                </Pressable>
              ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 16,
  },
  headerButton: {
    padding: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 16,
    marginBottom: 8,
  },
  searchButton: {
    width: 36,
    height: 32,
    marginRight: 8,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  searchField: {
    width: '48%',
    maxWidth: 220,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginRight: 8,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    paddingVertical: 0,
    paddingHorizontal: 6,
  },
  labelScroll: {
    flex: 1,
  },
  labelFilters: {
    paddingRight: 16,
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
  selectionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  selectionCount: {
    color: colors.text,
    fontWeight: '700',
    marginRight: 12,
  },
  selectionAction: {
    color: colors.accent,
    paddingVertical: 8,
    marginRight: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sheetHeading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  sheetEmpty: {
    color: colors.textMuted,
    fontSize: 14,
    paddingVertical: 12,
  },
  categoryOption: {
    paddingVertical: 12,
  },
  categoryText: {
    color: colors.text,
    fontSize: 16,
  },
  sortSelected: {
    color: colors.accent,
    fontWeight: '700',
  },
  empty: {
    color: colors.textMuted,
    padding: 16,
  },
});
