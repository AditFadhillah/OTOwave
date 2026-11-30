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
import { togglePlayPause } from '../services/playerController';
import { colors } from '../theme';

export function MiniPlayer() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const track = useActiveTrack();
  const { state } = usePlaybackState();
  const { position, duration } = useProgress(500);

  if (!track) {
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
            {track.title ?? ''}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {track.artist ?? ''}
          </Text>
        </View>
        <Pressable onPress={togglePlayPause} hitSlop={8} style={styles.button}>
          <Text style={styles.buttonText}>{isPlaying ? 'Pause' : 'Play'}</Text>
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
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  info: {
    flex: 1,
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
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.accent,
  },
  buttonText: {
    color: colors.background,
    fontWeight: '700',
  },
});
