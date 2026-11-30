import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

interface Props {
  visible: boolean;
  current: number;
  onSelect: (rate: number) => void;
  onClose: () => void;
}

export function SpeedModal({ visible, current, onSelect, onClose }: Props) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>Playback speed</Text>
          {SPEED_OPTIONS.map(rate => (
            <Pressable
              key={rate}
              onPress={() => {
                onSelect(rate);
                onClose();
              }}
              style={styles.option}>
              <Text style={[styles.optionText, rate === current && styles.selected]}>
                {rate}x
              </Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 32,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  heading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  option: {
    paddingVertical: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 16,
  },
  selected: {
    color: colors.accent,
    fontWeight: '700',
  },
});
