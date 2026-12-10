import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useActiveTrack } from 'react-native-track-player';
import {
  clearQueue,
  playPlaylistItem,
  playQueueIndex,
  removeFromQueue,
} from '../services/playerController';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { colors } from '../theme';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon } from './icons';

export function QueuePanel() {
  const playAndOpen = usePlayAndOpen();
  const playlistId = useQueueStore(s => s.playlist?.id);
  const playlist = usePlaylistStore(s => s.playlists.find(p => p.id === playlistId));
  const libraryItems = useUserLibraryStore(s => s.items);
  const activeTrack = useActiveTrack();
  const [playlistExpanded, setPlaylistExpanded] = useState(false);
  const tracks = useQueueStore(s => s.items);
  const expanded = useQueueStore(s => s.expanded);
  const setExpanded = useQueueStore(s => s.setExpanded);

  if (!playlist && tracks.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {playlist ? (
        <>
          <Pressable
            onPress={() => setPlaylistExpanded(!playlistExpanded)}
            style={styles.header}
            accessibilityRole="button"
            accessibilityState={{ expanded: playlistExpanded }}>
            <Text style={styles.headerText} numberOfLines={1}>
              {playlist.name} · {playlist.itemIds.filter(id =>
                libraryItems.some(item => item.id === id && !item.missing),
              ).length}
            </Text>
            {playlistExpanded ? (
              <ChevronDownIcon color={colors.textMuted} />
            ) : (
              <ChevronUpIcon color={colors.textMuted} />
            )}
          </Pressable>
          {playlistExpanded ? (
            <ScrollView style={styles.list}>
              {playlist.itemIds.map(id => {
                const item = libraryItems.find(track => track.id === id);
                if (!item || item.missing) {
                  return null;
                }
                return (
                  <Pressable
                    key={id}
                    onPress={() => playAndOpen(() => playPlaylistItem(id))}
                    style={styles.main}
                    accessibilityRole="button">
                    <Text
                      style={[styles.title, activeTrack?.id === id && styles.activeTitle]}
                      numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.artist} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
        </>
      ) : null}
      {tracks.length > 0 ? (
        <>
          <Pressable
            onPress={() => setExpanded(!expanded)}
            style={styles.header}
            accessibilityRole="button"
            accessibilityState={{ expanded }}>
            <Text style={styles.headerText}>Queue · {tracks.length}</Text>
            {expanded ? (
              <ChevronDownIcon color={colors.textMuted} />
            ) : (
              <ChevronUpIcon color={colors.textMuted} />
            )}
          </Pressable>
          {expanded ? (
            <>
              <ScrollView style={styles.list}>
                {tracks.map((track, index) => (
                  <View key={`${track.id}-${index}`} style={styles.row}>
                    <Pressable
                      onPress={() => playAndOpen(() => playQueueIndex(index))}
                      style={styles.main}
                      accessibilityRole="button">
                      <Text style={styles.title} numberOfLines={1}>
                        {track.title}
                      </Text>
                      <Text style={styles.artist} numberOfLines={1}>
                        {track.artist ?? ''}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeFromQueue(index)}
                      hitSlop={8}
                      style={styles.removeButton}
                      accessibilityLabel={`Remove ${track.title} from queue`}>
                      <CloseIcon color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
              <Pressable
                onPress={clearQueue}
                style={styles.clearButton}
                accessibilityRole="button">
                <Text style={styles.clearText}>Clear queue</Text>
              </Pressable>
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  headerText: {
    color: colors.text,
    fontWeight: '600',
    flexShrink: 1,
  },
  list: {
    maxHeight: 240,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  main: {
    flex: 1,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  title: {
    color: colors.text,
    fontSize: 14,
  },
  activeTitle: {
    color: colors.accent,
    fontWeight: '700',
  },
  artist: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  removeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    alignSelf: 'flex-end',
    margin: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  clearText: {
    color: colors.accent,
    fontWeight: '600',
  },
});
