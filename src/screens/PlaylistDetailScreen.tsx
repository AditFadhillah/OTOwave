import { useLayoutEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type CompositeNavigationProp, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { MoreIcon } from '../components/icons';
import { colors } from '../theme';

export function PlaylistDetailScreen() {
  const navigation = useNavigation<CompositeNavigationProp<
    NativeStackNavigationProp<PlaylistStackParamList, 'PlaylistDetail'>,
    NativeStackNavigationProp<RootStackParamList>
  >>();
  const { params } = useRoute<RouteProp<PlaylistStackParamList, 'PlaylistDetail'>>();
  const playlist = usePlaylistStore(s => s.playlists.find(p => p.id === params.id));
  const deletePlaylist = usePlaylistStore(s => s.deletePlaylist);
  const renamePlaylist = usePlaylistStore(s => s.renamePlaylist);
  const libraryItems = useUserLibraryStore(s => s.items);
  const positions = useLibraryStore(s => s.positions);
  const playAndOpen = usePlayAndOpen();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');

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

  function confirmDelete() {
    setMenuOpen(false);
    Alert.alert('Delete playlist?', 'Tracks stay in your library.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deletePlaylist(params.id);
          navigation.goBack();
        },
      },
    ]);
  }

  function closeMenu() {
    setMenuOpen(false);
    setRenaming(false);
  }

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
            No tracks yet. Use the + button on a track in Home or Library to add it here.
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
      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={closeMenu}>
        <Pressable style={styles.backdrop} onPress={closeMenu} accessibilityLabel="Close playlist options" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Text style={styles.sheetHeading}>{renaming ? 'Rename playlist' : playlist.name}</Text>
          {renaming ? (
            <>
              <TextInput
                style={styles.input}
                value={newName}
                onChangeText={setNewName}
                autoFocus
                accessibilityLabel="Playlist name"
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (newName.trim()) {
                    renamePlaylist(playlist.id, newName.trim());
                    closeMenu();
                  }
                }}
              />
              <Pressable
                style={styles.option}
                disabled={!newName.trim()}
                onPress={() => {
                  renamePlaylist(playlist.id, newName.trim());
                  closeMenu();
                }}
                accessibilityRole="button">
                <Text style={[styles.optionText, !newName.trim() && styles.disabled]}>Save</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={closeMenu} accessibilityRole="button">
                <Text style={styles.optionText}>Cancel</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={styles.option}
                onPress={() => {
                  setNewName(playlist.name);
                  setRenaming(true);
                }}
                accessibilityRole="button">
                <Text style={styles.optionText}>Rename playlist</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={confirmDelete} accessibilityRole="button">
                <Text style={styles.deleteText}>Delete playlist</Text>
              </Pressable>
            </>
          )}
        </View>
      </Modal>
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
    borderRadius: 12,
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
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
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  option: {
    paddingVertical: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 16,
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 16,
  },
});
