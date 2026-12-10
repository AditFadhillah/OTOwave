import { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import TrackPlayer, {
  useActiveTrack,
  useProgress,
} from 'react-native-track-player';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { useTrackArtwork } from '../hooks/useTrackArtwork';
import { PlaybackControls } from '../components/PlaybackControls';
import { LyricsView } from '../components/LyricsView';
import { AddToSheet } from '../components/AddToSheet';
import { MoreIcon } from '../components/icons';
import { SpeedModal } from '../components/SpeedModal';
import { TimeLabels } from '../components/TimeLabels';
import {
  setPlaybackRate,
  setRepeatSetting,
  toggleShuffle,
} from '../services/playerController';
import { RepeatSetting, usePlayerStore } from '../store/usePlayerStore';
import { colors } from '../theme';
import { formatTime } from '../utils/formatTime';
import type { RootStackParamList } from '../navigation/types';

const REPEAT_CYCLE: RepeatSetting[] = ['off', 'playlist'];
const SLEEP_OPTIONS_MINUTES = [15, 30, 60];

export function FullPlayerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const allItems = useLibraryItems();
  const track = useActiveTrack();
  const item = allItems.find(i => i.id === track?.id);
  const artwork = useTrackArtwork(item);
  const { position, duration } = useProgress(500);
  const [scrubValue, setScrubValue] = useState<number | null>(null);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [lyricsOpen, setLyricsOpen] = useState(false);

  const rate = usePlayerStore(s => s.rate);
  const shuffle = usePlayerStore(s => s.shuffle);
  const repeat = usePlayerStore(s => s.repeat);
  const sleepEndsAt = usePlayerStore(s => s.sleepEndsAt);
  const setSleepEndsAt = usePlayerStore(s => s.setSleepEndsAt);

  if (lyricsOpen) {
    return <LyricsView track={track} onClose={() => setLyricsOpen(false)} />;
  }

  if (!track) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Nothing playing. Pick something from the Library.</Text>
      </View>
    );
  }

  const shownPosition = scrubValue ?? position;
  const currentChapter = item?.chapters?.find(
    c => shownPosition >= c.startTime && shownPosition < c.endTime,
  );

  const nextRepeat = REPEAT_CYCLE[(REPEAT_CYCLE.indexOf(repeat) + 1) % REPEAT_CYCLE.length];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {item ? (
        <Pressable
          onPress={() => setOptionsOpen(true)}
          style={styles.optionsButton}
          accessibilityRole="button"
          accessibilityLabel="Track options">
          <MoreIcon color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.artwork}>
        {artwork ? (
          <Image source={{ uri: artwork }} style={styles.artworkImage} />
        ) : (
          <Text style={styles.artworkText}>{(item?.album ?? track.title ?? '?').charAt(0)}</Text>
        )}
      </View>

      <Text style={styles.title} numberOfLines={2}>{track.title}</Text>
      <Text style={styles.subtitle} numberOfLines={1}>
        {track.artist}
        {item?.album ? ` · ${item.album}` : ''}
      </Text>

      <Pressable
        onPress={() => setLyricsOpen(true)}
        style={styles.lyricsButton}
        accessibilityRole="button"
        accessibilityLabel="Open lyrics">
        <Text style={styles.settingText}>Lyrics</Text>
      </Pressable>

      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={duration > 0 ? duration : 1}
        value={shownPosition}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.surfaceAlt}
        thumbTintColor={colors.accent}
        onValueChange={setScrubValue}
        onSlidingComplete={value => {
          setScrubValue(null);
          TrackPlayer.seekTo(value);
        }}
      />
      <TimeLabels position={shownPosition} duration={duration} />

      <View style={styles.controls}>
        <PlaybackControls />
      </View>

      <View style={styles.settingsRow}>
        <Pressable onPress={() => setSpeedOpen(true)} style={styles.setting} accessibilityRole="button">
          <Text style={styles.settingText} numberOfLines={1} adjustsFontSizeToFit>Speed {rate}x</Text>
        </Pressable>
        <Pressable onPress={toggleShuffle} style={styles.setting} accessibilityRole="switch"
          accessibilityLabel="Shuffle" accessibilityState={{ checked: shuffle }}>
          <Text style={[styles.settingText, shuffle && styles.activeText]} numberOfLines={1} adjustsFontSizeToFit>Shuffle</Text>
        </Pressable>
        <Pressable onPress={() => setRepeatSetting(nextRepeat)} style={styles.setting} accessibilityRole="switch"
          accessibilityLabel="Repeat" accessibilityState={{ checked: repeat === 'playlist' }}>
          <Text style={[styles.settingText, repeat === 'playlist' && styles.activeText]} numberOfLines={1} adjustsFontSizeToFit>Repeat</Text>
        </Pressable>
        <Pressable onPress={() => setSleepOpen(true)} style={styles.setting} accessibilityRole="button"
          accessibilityLabel={sleepEndsAt ? 'Sleep timer active' : 'Sleep timer'}>
          <Text style={[styles.settingText, sleepEndsAt !== null && styles.activeText]}>Sleep</Text>
        </Pressable>
      </View>

      <Modal transparent visible={sleepOpen} animationType="fade" onRequestClose={() => setSleepOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSleepOpen(false)} accessibilityLabel="Close sleep timer" />
          <View style={styles.modalSheet}>
            <Text style={styles.modalHeading}>Sleep timer</Text>
            {sleepEndsAt ? (
              <Text style={styles.modalHint}>Ends in {formatTime(Math.max(0, (sleepEndsAt - Date.now()) / 1000))}</Text>
            ) : null}
            {[0, ...SLEEP_OPTIONS_MINUTES].map(minutes => (
              <Pressable key={minutes} style={styles.modalOption} accessibilityRole="button"
                onPress={() => {
                  setSleepEndsAt(minutes ? Date.now() + minutes * 60_000 : null);
                  setSleepOpen(false);
                }}>
                <Text style={styles.modalOptionText}>{minutes ? `${minutes} min` : 'Off'}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {item?.chapters ? (
        <View style={styles.chapters}>
          <Text style={styles.sectionLabel}>Chapters</Text>
          {item.chapters.map(chapter => (
            <Pressable
              key={chapter.id}
              onPress={() => TrackPlayer.seekTo(chapter.startTime)}
              style={styles.chapterRow}>
              <Text
                style={[
                  styles.chapterText,
                  chapter.id === currentChapter?.id && styles.chapterActive,
                ]}>
                {chapter.title}
              </Text>
              <Text style={styles.chapterTime}>{formatTime(chapter.startTime)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <SpeedModal
        visible={speedOpen}
        current={rate}
        onSelect={setPlaybackRate}
        onClose={() => setSpeedOpen(false)}
      />
      <AddToSheet
        item={optionsOpen ? item ?? null : null}
        onClose={() => setOptionsOpen(false)}
        onEdit={item ? () => {
          setOptionsOpen(false);
          navigation.navigate('EditItem', { id: item.id });
        } : undefined}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  empty: {
    color: colors.textMuted,
    padding: 24,
    textAlign: 'center',
    marginTop: 48,
  },
  optionsButton: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  artwork: {
    width: 220,
    height: 220,
    alignSelf: 'center',
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  artworkText: {
    color: colors.accent,
    fontSize: 72,
    fontWeight: '700',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  lyricsButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  controls: {
    marginVertical: 16,
  },
  settingsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  setting: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    margin: 4,
  },
  settingText: {
    color: colors.text,
    fontSize: 13,
  },
  activeText: {
    color: colors.accent,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 32,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  modalHeading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalHint: {
    color: colors.textMuted,
  },
  modalOption: {
    paddingVertical: 12,
  },
  modalOptionText: {
    color: colors.text,
    fontSize: 16,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 20,
    marginBottom: 4,
    textAlign: 'center',
  },
  chapters: {
    marginTop: 16,
  },
  chapterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceAlt,
  },
  chapterText: {
    color: colors.text,
    fontSize: 15,
  },
  chapterActive: {
    color: colors.accent,
    fontWeight: '700',
  },
  chapterTime: {
    color: colors.textMuted,
    fontSize: 13,
  },
});
