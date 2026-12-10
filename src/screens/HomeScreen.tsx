import { StyleSheet, Text, View, FlatList, Pressable } from 'react-native';
import { useNavigation, type CompositeNavigationProp, type NavigationProp } from '@react-navigation/native';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { playItem } from '../services/playerController';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useRecentStore } from '../store/useRecentStore';
import { TrackRow } from '../components/TrackRow';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { resumesPlayback } from '../types/audio';
import { colors } from '../theme';

export function HomeScreen() {
  const navigation = useNavigation<CompositeNavigationProp<NavigationProp<TabParamList>, NavigationProp<RootStackParamList>>>();
  const playAndOpen = usePlayAndOpen();
  const positions = useLibraryStore(s => s.positions);
  const entries = useRecentStore(s => s.entries);
  const playlists = usePlaylistStore(s => s.playlists);
  const allItems = useLibraryItems();
  const recent = entries.filter(entry =>
    entry.type === 'track'
      ? allItems.some(item => item.id === entry.id)
      : playlists.some(playlist => playlist.id === entry.id),
  );
  const inProgress = allItems.filter(
    item => resumesPlayback(item.category) && (positions[item.id] ?? 0) > 0,
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={inProgress}
        keyExtractor={item => item.id}
        ListHeaderComponent={
          <>
            <Text style={styles.heading}>Recently played</Text>
            {recent.length > 0 ? (
              <View style={styles.recentList} testID="recent-grid">
                {recent.map(entry => {
                  if (entry.type === 'playlist') {
                    const playlist = playlists.find(p => p.id === entry.id);
                    if (!playlist) {
                      return null;
                    }
                    return (
                      <View key={`playlist-${entry.id}`} style={styles.recentColumn} testID="recent-column">
                        <Pressable
                          style={styles.recentCard}
                          accessibilityRole="button"
                          accessibilityLabel={`Open playlist ${playlist.name}`}
                          onPress={() => navigation.navigate('Playlists', {
                            screen: 'PlaylistDetail',
                            params: { id: playlist.id },
                            initial: false,
                          })}>
                          <Text style={styles.recentTitle} numberOfLines={2}>{playlist.name}</Text>
                          <Text style={styles.recentSubtitle}>Playlist</Text>
                        </Pressable>
                      </View>
                    );
                  }
                  const item = allItems.find(i => i.id === entry.id);
                  if (!item) {
                    return null;
                  }
                  return (
                    <View key={`track-${entry.id}`} style={styles.recentColumn} testID="recent-column">
                      <Pressable
                        style={styles.recentCard}
                        accessibilityRole="button"
                        accessibilityLabel={`Play ${item.title}`}
                        onPress={() => playAndOpen(() => playItem(item))}>
                        <Text style={styles.recentTitle} numberOfLines={2}>{item.title}</Text>
                        <Text style={styles.recentSubtitle} numberOfLines={1}>{item.artist}</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.empty}>Your recently played audio will appear here.</Text>
            )}
            <Text style={styles.heading}>Continue listening</Text>
          </>
        }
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
            Nothing in progress yet. Pick something from the Library tab.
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
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  recentList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 12,
    marginBottom: 12,
  },
  recentColumn: {
    width: '33.333333%',
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  recentCard: {
    minHeight: 88,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'space-between',
  },
  recentTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  recentSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 8,
  },
  empty: {
    color: colors.textMuted,
    padding: 16,
  },
});
