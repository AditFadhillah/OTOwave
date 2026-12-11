import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { MoreIcon } from '../components/icons';
import { PlaylistOptionsSheet } from '../components/PlaylistOptionsSheet';
import { PlaylistArtwork } from '../components/PlaylistArtwork';
import { useLibraryItems } from '../hooks/useLibraryItems';
import type { PlaylistStackParamList } from '../navigation/types';
import { colors } from '../theme';

export function PlaylistsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<PlaylistStackParamList>>();
  const playlists = usePlaylistStore(s => s.playlists);
  const libraryItems = useLibraryItems();
  const createPlaylist = usePlaylistStore(s => s.createPlaylist);
  const [name, setName] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedPlaylist = playlists.find(playlist => playlist.id === selectedId);

  function create() {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    createPlaylist(trimmed);
    setName('');
  }

  return (
    <View style={styles.container}>
      <View style={styles.createRow}>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          onSubmitEditing={create}
          placeholder="New playlist name"
          placeholderTextColor={colors.textMuted}
          returnKeyType="done"
        />
        <Pressable onPress={create} style={styles.createButton}>
          <Text style={styles.createText}>Create</Text>
        </Pressable>
      </View>

      <FlatList
        data={playlists}
        keyExtractor={p => p.id}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No playlists yet. Create one above, then add tracks from a track's options menu.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable
              onPress={() => navigation.navigate('PlaylistDetail', { id: item.id })}
              style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Open playlist ${item.name}`}>
              <View style={styles.cover}>
                <PlaylistArtwork items={item.itemIds.slice(0, 4).map(id => libraryItems.find(track => track.id === id))}
                  iconSize={18} emptyIconSize={28} />
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.itemIds.length} {item.itemIds.length === 1 ? 'track' : 'tracks'}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => setSelectedId(item.id)} style={styles.moreButton}
              accessibilityRole="button" accessibilityLabel={`Options for playlist ${item.name}`}>
              <MoreIcon color={colors.textMuted} />
            </Pressable>
          </View>
        )}
      />
      {selectedPlaylist ? (
        <PlaylistOptionsSheet playlist={selectedPlaylist} onClose={() => setSelectedId(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  createRow: {
    flexDirection: 'row',
    padding: 16,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  createButton: {
    marginLeft: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.accent,
  },
  createText: {
    color: colors.background,
    fontWeight: '700',
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
    padding: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceAlt,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cover: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    marginRight: 12,
  },
  rowInfo: {
    flex: 1,
  },
  moreButton: {
    padding: 12,
    marginRight: 4,
  },
  pressed: {
    backgroundColor: colors.surfaceAlt,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  rowMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
});
