import { useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { exportDuvet, importDuvet } from '../services/duvetExport';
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

  return (
    <Pressable
      onPress={() => Alert.alert('Home options', 'Choose a parent folder for OTOwave/Audio.', [
        { text: 'Export Duvet', onPress: handleExport },
        { text: 'Import Duvet', onPress: handleImport },
        { text: 'Cancel', style: 'cancel' },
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
