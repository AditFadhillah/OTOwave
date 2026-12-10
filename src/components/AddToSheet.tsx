import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { addToQueueOrPlay } from '../services/playerController';
import { AudioItem } from '../types/audio';
import { colors } from '../theme';
import { CheckIcon } from './icons';

interface Props {
  item: AudioItem | null;
  onClose: () => void;
  onEdit?: () => void;
}

export function AddToSheet({ item, onClose, onEdit }: Props) {
  const playlists = usePlaylistStore(s => s.playlists);
  const addItem = usePlaylistStore(s => s.addItem);
  const removeItem = usePlaylistStore(s => s.removeItem);

  return (
    <Modal visible={item !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.heading} numberOfLines={1}>{item?.title}</Text>
          {onEdit ? (
            <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel="Edit track" hitSlop={8}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={styles.option}
          onPress={() => {
            if (item) {
              addToQueueOrPlay(item);
            }
            onClose();
          }}>
          <Text style={styles.optionText}>Add to queue</Text>
        </Pressable>

        <Text style={styles.section}>Playlists</Text>
        {playlists.length === 0 ? (
          <Text style={styles.empty}>No playlists yet. Create one in the Playlist tab.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {playlists.map(p => {
              const included = item ? p.itemIds.includes(item.id) : false;
              return (
                <Pressable
                  key={p.id}
                  style={styles.option}
                  onPress={() => {
                    if (!item) {
                      return;
                    }
                    if (included) {
                      removeItem(p.id, item.id);
                    } else {
                      addItem(p.id, item.id);
                    }
                  }}>
                  <Text style={styles.optionText} numberOfLines={1}>
                    {p.name}
                  </Text>
                  {included ? <CheckIcon color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  heading: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  editText: {
    color: colors.accent,
    fontSize: 16,
    marginLeft: 12,
  },
  section: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 12,
    marginBottom: 4,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 14,
    paddingVertical: 8,
  },
  list: {
    flexGrow: 0,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 16,
    flex: 1,
  },
});
