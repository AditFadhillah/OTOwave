import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exportDuvet, importDuvet } from '../services/duvetExport';
import { exportLibraryBackup, importLibraryBackup } from '../services/libraryBackup';
import { refreshMediaLibrary } from '../services/mediaLibrary';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { colors } from '../theme';
import { MoreIcon } from './icons';

export function HomeOptions() {
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [backupMenu, setBackupMenu] = useState(false);
  const insets = useSafeAreaInsets();

  function closeMenu() {
    setMenuOpen(false);
    setBackupMenu(false);
  }

  async function handleRefresh() {
    setBusy(true);
    setScanning(true);
    try {
      const result = await refreshMediaLibrary();
      closeMenu();
      if (result.failed || result.ambiguous) {
        Alert.alert(
          'Refresh needs attention',
          `${result.failed} file(s) could not be read; ${result.ambiguous} match(es) were ambiguous. Existing data was kept.`,
        );
      } else {
        Alert.alert('Library refreshed', 'Indexed audio was added without copying the original files.');
      }
    } catch (error) {
      closeMenu();
      Alert.alert('Refresh failed', error instanceof Error ? error.message : 'Could not refresh the audio library.');
    } finally {
      setScanning(false);
      setBusy(false);
    }
  }

  async function handleExport() {
    closeMenu();
    setBusy(true);
    try {
      const result = await exportDuvet(useUserLibraryStore.getState().items);
      if (result === 'exported') {
        Alert.alert('Export complete', 'Duvet and its backup JSON were saved in the selected folder.');
      } else if (result === 'exists') {
        Alert.alert('Export complete', 'The existing audio was kept and a new backup JSON was saved.');
      }
    } catch (error) {
      Alert.alert('Export failed', error instanceof Error ? error.message : 'Could not export the audio file.');
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    closeMenu();
    setBusy(true);
    try {
      const result = await importDuvet();
      if (result === 'imported') {
        Alert.alert('Import complete', 'Duvet and its saved lyrics and playlist memberships were restored.');
      }
    } catch (error) {
      Alert.alert('Import failed', error instanceof Error ? error.message : 'Could not import the backup.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLibraryBackup(importing: boolean) {
    closeMenu();
    setBusy(true);
    try {
      const result = importing ? await importLibraryBackup() : await exportLibraryBackup();
      if (result !== 'cancelled') {
        Alert.alert(
          importing ? 'Library backup restored' : 'Library backup saved',
          importing
            ? 'Lyrics, track details, and playlists were restored. Refresh phone audio to reconnect missing files.'
            : 'A JSON snapshot was saved. Audio files are not included.',
        );
      }
    } catch (error) {
      Alert.alert('Library backup failed', error instanceof Error ? error.message : 'Could not process the backup.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        onPress={() => setMenuOpen(true)}
        disabled={busy && !scanning}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Home options">
        <MoreIcon color={busy ? colors.textMuted : colors.text} />
      </Pressable>
      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={closeMenu}>
        <Pressable style={styles.backdrop} onPress={closeMenu} accessibilityLabel="Close home options" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Text style={styles.heading}>{backupMenu ? 'Library backup' : 'Home options'}</Text>
          {backupMenu ? (
            <>
              <Text style={styles.hint}>Choose the parent folder of OTOwave.</Text>
              <Pressable style={styles.option} onPress={() => handleLibraryBackup(false)} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Export metadata</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => handleLibraryBackup(true)} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Import metadata</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => setBackupMenu(false)} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Back</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable style={styles.option} onPress={handleRefresh} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>{scanning ? 'Scanning audio (this may take a while)…' : 'Refresh phone audio'}</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => setBackupMenu(true)} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Library backup</Text>
              </Pressable>
              <Text style={styles.hint}>For Duvet, choose the parent folder of OTOwave.</Text>
              <Pressable style={styles.option} onPress={handleExport} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Export Duvet</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={handleImport} disabled={busy} accessibilityRole="button">
                <Text style={styles.optionText}>Import Duvet</Text>
              </Pressable>
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { padding: 12 },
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
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 8,
  },
  option: {
    paddingVertical: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 16,
  },
});
