import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AudioItem } from '../types/audio';
import { colors } from '../theme';
import { formatTime } from '../utils/formatTime';

interface Props {
  item: AudioItem;
  resumeAt?: number;
  onPress: () => void;
}

export function TrackRow({ item, resumeAt, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button">
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {item.artist}
          {item.album ? ` · ${item.album}` : ''}
        </Text>
      </View>
      {resumeAt && resumeAt > 0 ? (
        <Text style={styles.resume}>{formatTime(resumeAt)}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  pressed: {
    backgroundColor: colors.surfaceAlt,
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
  resume: {
    color: colors.accent,
    fontSize: 13,
    marginLeft: 12,
  },
});
