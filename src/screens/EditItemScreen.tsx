import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { stopIfCurrent } from '../services/playerController';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import type { RootStackParamList } from '../navigation/types';
import type { AudioCategory } from '../types/audio';
import { colors } from '../theme';

const CATEGORIES: { value: AudioCategory; label: string }[] = [
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcast' },
  { value: 'audiobook', label: 'Audiobook' },
];

// Removing only forgets the item in OTOwave; the original file on the phone is never touched.
export function EditItemScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'EditItem'>>();
  const item = useUserLibraryStore(s => s.items.find(i => i.id === params.id));
  const updateItem = useUserLibraryStore(s => s.updateItem);
  const removeItem = useUserLibraryStore(s => s.removeItem);

  const [title, setTitle] = useState(item?.title ?? '');
  const [artist, setArtist] = useState(item?.artist ?? '');
  const [album, setAlbum] = useState(item?.album ?? '');
  const [category, setCategory] = useState<AudioCategory>(item?.category ?? 'music');

  if (!item) {
    return null;
  }

  function save() {
    updateItem(params.id, {
      title: title.trim() || item?.title,
      artist: artist.trim(),
      album: album.trim() || undefined,
      category,
    });
    navigation.goBack();
  }

  function confirmRemove() {
    Alert.alert(
      'Remove from OTOwave?',
      'The audio file on your phone will not be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            stopIfCurrent(params.id);
            removeItem(params.id);
            useQueueStore.getState().removeById(params.id);
            usePlaylistStore.getState().removeItemEverywhere(params.id);
            navigation.goBack();
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Title</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Artist</Text>
      <TextInput
        style={styles.input}
        value={artist}
        onChangeText={setArtist}
        placeholder="Artist, host or author"
        placeholderTextColor={colors.textMuted}
      />

      <Text style={styles.label}>Album</Text>
      <TextInput
        style={styles.input}
        value={album}
        onChangeText={setAlbum}
        placeholder="Album, show or book"
        placeholderTextColor={colors.textMuted}
      />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>
        {CATEGORIES.map(c => (
          <Pressable
            key={c.value}
            onPress={() => setCategory(c.value)}
            style={[styles.chip, category === c.value && styles.chipActive]}>
            <Text style={[styles.chipText, category === c.value && styles.chipTextActive]}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={save} style={styles.saveButton}>
        <Text style={styles.saveText}>Save</Text>
      </Pressable>
      <Pressable onPress={confirmRemove} style={styles.removeButton}>
        <Text style={styles.removeText}>Remove from app</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: colors.accent,
  },
  chipText: {
    color: colors.text,
  },
  chipTextActive: {
    color: colors.background,
    fontWeight: '700',
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
  },
  saveText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  removeButton: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  removeText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 16,
  },
});
