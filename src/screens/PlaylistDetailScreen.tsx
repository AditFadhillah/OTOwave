import { useEffect } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { playItem, playPlaylist } from '../services/playerController';
import type { RootStackParamList } from '../navigation/types';
import type { AudioItem } from '../types/audio';
import { CloseIcon } from '../components/icons';
import { colors } from '../theme';

export function PlaylistDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'PlaylistDetail'>>();
  const playlist = usePlaylistStore(s => s.playlists.find(p => p.id === params.id));
  const removeTrack = usePlaylistStore(s => s.removeItem);
  const deletePlaylist = usePlaylistStore(s => s.deletePlaylist);
  const libraryItems = useUserLibraryStore(s => s.items);

  const name = playlist?.name;
  useEffect(() => {
    if (name) {
      navigation.setOptions({ title: name });
    }
  }, [name, navigation]);

  if (!playlist) {
    return null;
  }

  // Tracks removed from the library are skipped here; the playlist entry is cleaned up on removal.
  const tracks = playlist.itemIds
    .map(id => libraryItems.find(i => i.id === id))
    .filter((i): i is AudioItem => Boolean(i));

  function confirmDelete() {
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

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Pressable
          onPress={() => playPlaylist(tracks, false)}
          disabled={tracks.length === 0}
          style={[styles.button, styles.primary, tracks.length === 0 && styles.disabled]}>
          <Text style={styles.primaryText}>Play</Text>
        </Pressable>
        <Pressable
          onPress={() => playPlaylist(tracks, true)}
          disabled={tracks.length === 0}
          style={[styles.button, styles.secondary, tracks.length === 0 && styles.disabled]}>
          <Text style={styles.secondaryText}>Shuffle</Text>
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
          <View style={styles.row}>
            <Pressable onPress={() => playItem(item)} style={styles.info}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              {item.artist ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {item.artist}
                </Text>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => removeTrack(params.id, item.id)}
              hitSlop={8}
              style={styles.removeButton}
              accessibilityLabel={`Remove ${item.title} from playlist`}>
              <CloseIcon color={colors.textMuted} />
            </Pressable>
          </View>
        )}
        ListFooterComponent={
          <Pressable onPress={confirmDelete} style={styles.deleteButton}>
            <Text style={styles.deleteText}>Delete playlist</Text>
          </Pressable>
        }
      />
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 12,
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  removeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    margin: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 16,
  },
});
