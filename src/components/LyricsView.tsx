import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { State, usePlaybackState, type Track } from 'react-native-track-player';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { skipToNextItem, skipToPreviousItem, togglePlayPause } from '../services/playerController';
import { useLyricsStore } from '../store/useLyricsStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { useTrackArtwork } from '../hooks/useTrackArtwork';
import { colors } from '../theme';
import { CloseIcon, MoreIcon, NextIcon, PauseIcon, PlayIcon, PreviousIcon } from './icons';

interface Props {
  track: Track | undefined;
  onClose: () => void;
}

interface LyricsDraft {
  id: string;
  title: string;
  text: string;
}

export function LyricsView({ track, onClose }: Props) {
  const lyrics = useLyricsStore(s => (track?.id ? s.lyrics[track.id] : undefined));
  const item = useUserLibraryStore(s => s.items.find(candidate => candidate.id === track?.id));
  const artwork = useTrackArtwork(item);
  const setLyrics = useLyricsStore(s => s.setLyrics);
  const { state } = usePlaybackState();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const [draft, setDraft] = useState<LyricsDraft | null>(null);
  const isPlaying = state === State.Playing || state === State.Buffering;

  function editLyrics() {
    setMenuOpen(false);
    if (track?.id) {
      setDraft({ id: track.id, title: track.title ?? 'Untitled', text: lyrics ?? '' });
    }
  }

  function saveLyrics() {
    if (!draft) {
      return;
    }
    if (!useUserLibraryStore.getState().items.some(candidate => candidate.id === draft.id)) {
      Alert.alert('Cannot save lyrics', 'This track is no longer in your library.');
      return;
    }
    setLyrics(draft.id, draft.text);
    setDraft(null);
  }

  return (
    <View style={styles.container}>
      <View style={styles.player}>
        {artwork || track?.artwork ? (
          <Image source={{ uri: artwork ?? track?.artwork }} style={styles.artwork} />
        ) : (
          <View style={[styles.artwork, styles.artworkPlaceholder]}>
            <Text style={styles.artworkText}>{(track?.title ?? '?').charAt(0)}</Text>
          </View>
        )}
        <View style={styles.trackInfo}>
          <Text style={styles.title} numberOfLines={1}>{track?.title ?? 'Loading track'}</Text>
          <Text style={styles.artist} numberOfLines={1}>{track?.artist ?? ''}</Text>
        </View>
        <Pressable onPress={skipToPreviousItem} style={styles.control} accessibilityRole="button" accessibilityLabel="Previous">
          <PreviousIcon color={colors.text} />
        </Pressable>
        <Pressable onPress={togglePlayPause} style={styles.control} accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <PauseIcon color={colors.text} /> : <PlayIcon color={colors.text} />}
        </Pressable>
        <Pressable onPress={skipToNextItem} style={styles.control} accessibilityRole="button" accessibilityLabel="Next">
          <NextIcon color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.header}>
        <Text style={styles.heading}>Lyrics</Text>
        <Pressable
          onPress={() => setMenuOpen(true)}
          disabled={!track?.id}
          style={styles.control}
          accessibilityRole="button"
          accessibilityLabel="Lyrics options">
          <MoreIcon color={track?.id ? colors.text : colors.textMuted} />
        </Pressable>
        <Pressable onPress={onClose} style={styles.control} accessibilityRole="button" accessibilityLabel="Close lyrics">
          <CloseIcon color={colors.text} />
        </Pressable>
      </View>
      <ScrollView key={track?.id} style={styles.lyrics} contentContainerStyle={styles.lyricsContent}>
        <Text style={lyrics ? styles.lyricsText : styles.empty}>
          {lyrics || (track ? 'No lyrics yet. Use the options menu to add them.' : 'Loading track...')}
        </Text>
      </ScrollView>

      <Modal
        visible={menuOpen || draft !== null}
        transparent
        animationType="slide"
        onRequestClose={() => draft ? setDraft(null) : setMenuOpen(false)}>
        {draft ? (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[styles.editor, { paddingTop: Math.max(insets.top, 24), paddingBottom: Math.max(insets.bottom, 24) }]}>
            <Text style={styles.editorHeading}>Edit lyrics</Text>
            <Text style={styles.editorTitle} numberOfLines={1}>{draft.title}</Text>
            <TextInput
              style={styles.input}
              multiline
              textAlignVertical="top"
              value={draft.text}
              onChangeText={text => setDraft(current => current ? { ...current, text } : null)}
              placeholder="Paste or type lyrics here"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Lyrics text"
            />
            <View style={styles.editorActions}>
              <Pressable onPress={() => setDraft(null)} style={styles.action} accessibilityRole="button">
                <Text style={styles.optionText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={saveLyrics} style={styles.action} accessibilityRole="button">
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        ) : (
          <>
            <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)} accessibilityLabel="Close lyrics options" />
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
              <Pressable onPress={editLyrics} style={styles.option} accessibilityRole="button">
                <Text style={styles.optionText}>Edit lyrics</Text>
              </Pressable>
            </View>
          </>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  player: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, backgroundColor: colors.surface },
  artwork: { width: 48, height: 48, borderRadius: 6, marginRight: 10 },
  artworkPlaceholder: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  artworkText: { color: colors.accent, fontSize: 20, fontWeight: '700' },
  trackInfo: { flex: 1, marginRight: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  artist: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  control: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, backgroundColor: colors.surfaceAlt },
  heading: { flex: 1, color: colors.text, fontSize: 22, fontWeight: '700' },
  lyrics: { flex: 1 },
  lyricsContent: { padding: 24, paddingBottom: 48 },
  lyricsText: { color: colors.text, fontSize: 20, lineHeight: 30 },
  empty: { color: colors.textMuted, fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 20, paddingBottom: 32 },
  option: { paddingVertical: 18 },
  optionText: { color: colors.text, fontSize: 16 },
  editor: { flex: 1, backgroundColor: colors.background, padding: 24 },
  editorHeading: { color: colors.text, fontSize: 22, fontWeight: '700' },
  editorTitle: { color: colors.textMuted, marginVertical: 12, fontSize: 15 },
  input: { flex: 1, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: 10, padding: 12, fontSize: 16 },
  editorActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
  action: { paddingHorizontal: 16, paddingVertical: 12 },
  saveText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
});
