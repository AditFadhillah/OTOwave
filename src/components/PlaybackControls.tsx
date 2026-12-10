import { Pressable, StyleSheet, Text, View } from 'react-native';
import { State, usePlaybackState } from 'react-native-track-player';
import { JUMP_SECONDS, jumpBy, skipToNextItem, skipToPreviousItem, togglePlayPause } from '../services/playerController';
import { colors } from '../theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  primary?: boolean;
}

function ControlButton({ label, onPress, primary }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={[styles.button, primary && styles.primary]}
      accessibilityRole="button">
      <Text style={[styles.label, primary && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

export function PlaybackControls() {
  const { state } = usePlaybackState();
  const isPlaying = state === State.Playing || state === State.Buffering;

  return (
    <View style={styles.row}>
      <ControlButton label="Prev" onPress={skipToPreviousItem} />
      <ControlButton label={`-${JUMP_SECONDS}s`} onPress={() => jumpBy(-JUMP_SECONDS)} />
      <ControlButton
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={togglePlayPause}
        primary
      />
      <ControlButton label={`+${JUMP_SECONDS}s`} onPress={() => jumpBy(JUMP_SECONDS)} />
      <ControlButton label="Next" onPress={skipToNextItem} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.surfaceAlt,
  },
  label: {
    color: colors.text,
    fontWeight: '600',
  },
  primary: {
    backgroundColor: colors.accent,
    width: 76,
    alignItems: 'center',
  },
  primaryLabel: {
    color: colors.background,
  },
});
