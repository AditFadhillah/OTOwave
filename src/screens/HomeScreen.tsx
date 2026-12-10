import { useState } from 'react';
import { StyleSheet, Text, View, FlatList, Pressable, Image } from 'react-native';
import { useNavigation, type CompositeNavigationProp, type NavigationProp } from '@react-navigation/native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { useTrackArtwork } from '../hooks/useTrackArtwork';
import { playItem } from '../services/playerController';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useRecentStore } from '../store/useRecentStore';
import { TrackRow } from '../components/TrackRow';
import { LibraryIcon, PlaylistIcon } from '../components/icons';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { resumesPlayback, type AudioItem } from '../types/audio';
import { colors } from '../theme';

function ArtworkTile({ item }: { item?: AudioItem }) {
  const artwork = useTrackArtwork(item);
  const [failedArtwork, setFailedArtwork] = useState<string>();

  return (
    <View style={styles.artworkTile} testID="recent-artwork-tile">
      {artwork && artwork !== failedArtwork ? (
        <Image source={{ uri: artwork }} style={styles.artworkImage}
          onError={() => setFailedArtwork(artwork)} accessible={false} />
      ) : (
        <LibraryIcon size={28} color={colors.textMuted} />
      )}
    </View>
  );
}

function RecentCardArtwork({ items, playlist }: { items: (AudioItem | undefined)[]; playlist?: boolean }) {
  return (
    <>
      {playlist ? (
        items.length ? (
          <View style={styles.collage} testID="playlist-artwork">
            {Array.from({ length: 4 }, (_, index) => (
              <View key={index} style={styles.collageCell}>
                <ArtworkTile item={items[index]} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.artworkTile}><PlaylistIcon size={36} color={colors.textMuted} /></View>
        )
      ) : <ArtworkTile item={items[0]} />}
      <Svg style={styles.gradient} width="100%" height="65%" pointerEvents="none">
        <Defs>
          <LinearGradient id="recent-card-gradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.88" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#recent-card-gradient)" />
      </Svg>
    </>
  );
}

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
                          <RecentCardArtwork playlist items={playlist.itemIds.slice(0, 4).map(id => allItems.find(item => item.id === id))} />
                          <Text style={styles.recentTitle} numberOfLines={2}>{playlist.name}</Text>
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
                        <RecentCardArtwork items={[item]} />
                        <Text style={styles.recentTitle} numberOfLines={2}>{item.title}</Text>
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
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  artworkTile: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  collage: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  collageCell: {
    width: '50%',
    height: '50%',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  recentTitle: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  empty: {
    color: colors.textMuted,
    padding: 16,
  },
});
