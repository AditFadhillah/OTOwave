import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useActiveTrack } from 'react-native-track-player';
import {
  clearQueue,
  playQueueIndex,
  removeFromQueue,
} from '../services/playerController';
import { useQueueStore } from '../store/useQueueStore';
import { colors } from '../theme';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon } from './icons';

export function QueuePanel() {
  const tracks = useQueueStore(s => s.tracks);
  const expanded = useQueueStore(s => s.expanded);
  const setExpanded = useQueueStore(s => s.setExpanded);
  const activeId = useActiveTrack()?.id;

  if (tracks.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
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
            {tracks.map((track, index) => {
              const isActive = track.id === activeId;
              return (
                <View key={`${track.id}-${index}`} style={styles.row}>
                  <Pressable
                    onPress={() => playQueueIndex(index)}
                    style={styles.main}
                    accessibilityRole="button">
                    <Text
                      style={[styles.title, isActive && styles.activeTitle]}
                      numberOfLines={1}>
                      {track.title ?? 'Untitled'}
                    </Text>
                    <Text style={styles.artist} numberOfLines={1}>
                      {track.artist ?? ''}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => removeFromQueue(index)}
                    hitSlop={8}
                    style={styles.removeButton}
                    accessibilityLabel={`Remove ${track.title ?? 'track'} from queue`}>
                    <CloseIcon color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
          <Pressable
            onPress={clearQueue}
            style={styles.clearButton}
            accessibilityRole="button">
            <Text style={styles.clearText}>Clear queue</Text>
          </Pressable>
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
