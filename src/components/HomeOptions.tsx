import { useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { exportDuvet, importDuvet } from '../services/duvetExport';
import { exportLibraryBackup, importLibraryBackup } from '../services/libraryBackup';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { colors } from '../theme';
import { MoreIcon } from './icons';

export function HomeOptions() {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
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
      setExporting(false);
    }
  }

  async function handleImport() {
    setExporting(true);
    try {
      const result = await importDuvet();
      if (result === 'imported') {
        Alert.alert('Import complete', 'Duvet and its saved lyrics and playlist memberships were restored.');
      }
    } catch (error) {
      Alert.alert('Import failed', error instanceof Error ? error.message : 'Could not import the backup.');
    } finally {
      setExporting(false);
    }
  }

  async function handleLibraryBackup(importing: boolean) {
    setExporting(true);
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
      setExporting(false);
    }
  }

  function showLibraryOptions() {
    Alert.alert('Library backup', 'Choose the parent folder of OTOwave.', [
      { text: 'Export metadata', onPress: () => handleLibraryBackup(false) },
      { text: 'Import metadata', onPress: () => handleLibraryBackup(true) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <Pressable
      onPress={() => Alert.alert('Home options', 'Choose a parent folder for OTOwave/Audio.', [
        { text: 'Export Duvet', onPress: handleExport },
        { text: 'Import Duvet', onPress: handleImport },
        { text: 'Library backup', onPress: showLibraryOptions },
      ])}
      disabled={exporting}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel="Home options">
      <MoreIcon color={exporting ? colors.textMuted : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 12 },
});
