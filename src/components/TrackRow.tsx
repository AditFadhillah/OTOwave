import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { resumesPlayback, type AudioItem } from '../types/audio';
import { colors } from '../theme';
import { formatTime } from '../utils/formatTime';
import { AddToSheet } from './AddToSheet';
import { CheckIcon, MoreIcon } from './icons';

interface Props {
  item: AudioItem;
  resumeAt?: number;
  onPress: () => void;
  onEdit?: () => void;
  onLongPress?: () => void;
  selectionMode?: boolean;
  selected?: boolean;
}

export function TrackRow({ item, resumeAt, onPress, onEdit, onLongPress, selectionMode = false, selected = false }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const subtitle = [item.artist, item.album].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        accessibilityRole={selectionMode ? 'checkbox' : 'button'}
        accessibilityState={selectionMode ? { checked: selected } : undefined}
        accessibilityHint={onLongPress && !selectionMode ? 'Hold to select multiple tracks.' : undefined}
        accessibilityActions={onLongPress && !selectionMode ? [{ name: 'select', label: 'Select track' }] : undefined}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'select') {
            onLongPress?.();
          }
        }}>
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
        {resumesPlayback(item.category) && resumeAt && resumeAt > 0 ? (
          <Text style={styles.resume}>{formatTime(resumeAt)}</Text>
        ) : null}
      </Pressable>
      {selectionMode ? (
        <Pressable
          onPress={onPress}
          style={styles.addButton}
          accessible={false}>
          <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
            {selected ? <CheckIcon size={16} color={colors.background} /> : null}
          </View>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => setSheetOpen(true)}
          hitSlop={8}
          style={styles.addButton}
          accessibilityRole="button"
          accessibilityLabel={`Options for ${item.title}`}>
          <MoreIcon color={colors.textMuted} />
        </Pressable>
      )}
      <AddToSheet item={sheetOpen ? item : null} onClose={() => setSheetOpen(false)} onEdit={onEdit ? () => {
        setSheetOpen(false);
        onEdit();
      } : undefined} />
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
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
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
