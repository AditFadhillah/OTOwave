import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { formatTime } from '../utils/formatTime';

interface Props {
  position: number;
  duration: number;
}

export function TimeLabels({ position, duration }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.text}>{formatTime(position)}</Text>
      <Text style={styles.text}>{duration > 0 ? formatTime(duration) : '--:--'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  text: {
    color: colors.textMuted,
    fontSize: 12,
  },
});
