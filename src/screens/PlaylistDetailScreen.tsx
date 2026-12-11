import { useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type CompositeNavigationProp, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { playPlaylist, playPlaylistItem } from '../services/playerController';
import { useQueueStore } from '../store/useQueueStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import type { PlaylistStackParamList, RootStackParamList } from '../navigation/types';
import type { AudioItem } from '../types/audio';
import { TrackRow } from '../components/TrackRow';
import { PlaylistOptionsSheet } from '../components/PlaylistOptionsSheet';
import { MoreIcon } from '../components/icons';
import { colors } from '../theme';

export function PlaylistDetailScreen() {
  const navigation = useNavigation<CompositeNavigationProp<
    NativeStackNavigationProp<PlaylistStackParamList, 'PlaylistDetail'>,
    NativeStackNavigationProp<RootStackParamList>
  >>();
  const { params } = useRoute<RouteProp<PlaylistStackParamList, 'PlaylistDetail'>>();
  const playlist = usePlaylistStore(s => s.playlists.find(p => p.id === params.id));
  const libraryItems = useUserLibraryStore(s => s.items);
  const positions = useLibraryStore(s => s.positions);
  const playAndOpen = usePlayAndOpen();
  const [menuOpen, setMenuOpen] = useState(false);

  const name = playlist?.name;
  useLayoutEffect(() => {
    if (name) {
      navigation.setOptions({ title: name });
    }
  }, [name, navigation]);

  if (!playlist) {
    return null;
  }
  const playlistId = playlist.id;

  // Tracks removed from the library are skipped here; the playlist entry is cleaned up on removal.
  const tracks = playlist.itemIds
    .map(id => libraryItems.find(i => i.id === id))
    .filter((i): i is AudioItem => Boolean(i && !i.missing));

  function selectTrack(item: AudioItem) {
    playAndOpen(() => {
      if (useQueueStore.getState().playlist?.id === playlistId) {
        return playPlaylistItem(item.id);
      }
      return playPlaylist(playlistId, tracks, usePlayerStore.getState().shuffle, item.id);
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Pressable
          onPress={() => playAndOpen(() => playPlaylist(playlist.id, tracks, false))}
          disabled={tracks.length === 0}
          style={[styles.button, styles.primary, tracks.length === 0 && styles.disabled]}>
          <Text style={styles.primaryText}>Play</Text>
        </Pressable>
        <Pressable
          onPress={() => playAndOpen(() => playPlaylist(playlist.id, tracks, true))}
          disabled={tracks.length === 0}
          style={[styles.button, styles.secondary, tracks.length === 0 && styles.disabled]}>
          <Text style={styles.secondaryText}>Shuffle</Text>
        </Pressable>
        <Pressable
          onPress={() => setMenuOpen(true)}
          style={styles.moreButton}
          accessibilityRole="button"
          accessibilityLabel="Playlist options">
          <MoreIcon color={colors.text} />
        </Pressable>
      </View>

      <FlatList
        data={tracks}
        keyExtractor={i => i.id}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No tracks yet. Use a track's options menu in Home or Library to add it here.
          </Text>
        }
        renderItem={({ item }) => (
          <TrackRow
            item={item}
            resumeAt={positions[item.id]}
            onPress={() => selectTrack(item)}
            onEdit={() => navigation.navigate('EditItem', { id: item.id })}
          />
        )}
      />
      {menuOpen ? (
        <PlaylistOptionsSheet playlist={playlist} onClose={() => setMenuOpen(false)} onDeleted={() => navigation.goBack()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
  },
  primary: {
    backgroundColor: colors.accent,
    marginRight: 8,
  },
  secondary: {
    backgroundColor: colors.surfaceAlt,
    marginLeft: 8,
  },
  disabled: {
    opacity: 0.4,
  },
  moreButton: {
    justifyContent: 'center',
    paddingHorizontal: 10,
    marginLeft: 8,
  },
  primaryText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
    padding: 24,
  },
});
