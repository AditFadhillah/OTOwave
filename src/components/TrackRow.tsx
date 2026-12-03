import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AudioItem } from '../types/audio';
import { colors } from '../theme';
import { formatTime } from '../utils/formatTime';
import { AddToSheet } from './AddToSheet';
import { PlusIcon } from './icons';

interface Props {
  item: AudioItem;
  resumeAt?: number;
  onPress: () => void;
  onEdit?: () => void;
}

export function TrackRow({ item, resumeAt, onPress, onEdit }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const subtitle = [item.artist, item.album].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        accessibilityRole="button">
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {item.category !== 'music' && resumeAt && resumeAt > 0 ? (
          <Text style={styles.resume}>{formatTime(resumeAt)}</Text>
        ) : null}
      </Pressable>
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          style={styles.textButton}
          accessibilityLabel={`Edit ${item.title}`}>
          <Text style={styles.textButtonLabel}>Edit</Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={() => setSheetOpen(true)}
        hitSlop={8}
        style={styles.addButton}
        accessibilityLabel={`Add ${item.title} to queue or playlist`}>
        <PlusIcon color={colors.textMuted} />
      </Pressable>
      <AddToSheet item={sheetOpen ? item : null} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 8,
  },
  pressed: {
    backgroundColor: colors.surfaceAlt,
  },
  textButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  textButtonLabel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
