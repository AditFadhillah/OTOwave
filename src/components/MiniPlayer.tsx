import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  State,
  useActiveTrack,
  usePlaybackState,
  useProgress,
} from 'react-native-track-player';
import type { RootStackParamList } from '../navigation/types';
import {
  skipToNextItem,
  skipToPreviousItem,
  togglePlayPause,
} from '../services/playerController';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { colors } from '../theme';
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from './icons';

export function MiniPlayer() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const track = useActiveTrack();
  const queueLength = useQueueStore(s => s.items.length);
  const playlistId = useQueueStore(s => s.playlist?.id);
  const playlist = usePlaylistStore(s => s.playlists.find(p => p.id === playlistId));
  const { state } = usePlaybackState();
  const { position, duration } = useProgress(500);

  if (!track && queueLength === 0 && !playlist) {
    return null;
  }

  const isPlaying = state === State.Playing || state === State.Buffering;
  const percent = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <Pressable
      onPress={() => navigation.navigate('FullPlayer')}
      style={styles.container}
      accessibilityRole="button">
      <View style={[styles.progress, { width: `${percent}%` }]} />
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {track ? track.title ?? '' : playlist ? 'Playlist ready' : 'Queue ready'}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {track ? track.artist ?? '' : playlist ? playlist.name : `${queueLength} in queue, tap play`}
          </Text>
        </View>
        <Pressable
          onPress={skipToPreviousItem}
          hitSlop={8}
          style={styles.iconButton}
          accessibilityLabel="Previous">
          <PreviousIcon color={colors.text} />
        </Pressable>
        <Pressable
          onPress={togglePlayPause}
          hitSlop={8}
          style={[styles.iconButton, styles.playButton]}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? (
            <PauseIcon color={colors.background} />
          ) : (
            <PlayIcon color={colors.background} />
          )}
        </Pressable>
        <Pressable
          onPress={skipToNextItem}
          hitSlop={8}
          style={styles.iconButton}
          accessibilityLabel="Next">
          <NextIcon color={colors.text} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceAlt,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surface,
  },
  progress: {
    height: 2,
    backgroundColor: colors.accent,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  info: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  artist: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  playButton: {
    backgroundColor: colors.accent,
  },
});
