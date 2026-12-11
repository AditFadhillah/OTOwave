import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePlaylistStore, type Playlist } from '../store/usePlaylistStore';
import { colors } from '../theme';

interface Props {
  playlist: Playlist;
  onClose: () => void;
  onDeleted?: () => void;
}

export function PlaylistOptionsSheet({ playlist, onClose, onDeleted }: Props) {
  const insets = useSafeAreaInsets();
  const renamePlaylist = usePlaylistStore(s => s.renamePlaylist);
  const deletePlaylist = usePlaylistStore(s => s.deletePlaylist);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(playlist.name);

  function save() {
    const trimmed = newName.trim();
    if (trimmed) {
      renamePlaylist(playlist.id, trimmed);
      onClose();
    }
  }

  function confirmDelete() {
    onClose();
    Alert.alert('Delete playlist?', 'Tracks stay in your library.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deletePlaylist(playlist.id);
          onDeleted?.();
        },
      },
    ]);
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close playlist options" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        <Text style={styles.sheetHeading}>{renaming ? 'Rename playlist' : playlist.name}</Text>
        {renaming ? (
          <>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              accessibilityLabel="Playlist name"
              returnKeyType="done"
              onSubmitEditing={save}
            />
            <Pressable style={styles.option} disabled={!newName.trim()} onPress={save} accessibilityRole="button">
              <Text style={[styles.optionText, !newName.trim() && styles.disabled]}>Save</Text>
            </Pressable>
            <Pressable style={styles.option} onPress={onClose} accessibilityRole="button">
              <Text style={styles.optionText}>Cancel</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable style={styles.option} onPress={() => setRenaming(true)} accessibilityRole="button">
              <Text style={styles.optionText}>Rename playlist</Text>
            </Pressable>
            <Pressable style={styles.option} onPress={confirmDelete} accessibilityRole="button">
              <Text style={styles.deleteText}>Delete playlist</Text>
            </Pressable>
          </>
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
  },
  sheetHeading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  option: {
    paddingVertical: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 16,
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 16,
  },
  disabled: {
    opacity: 0.4,
  },
});
