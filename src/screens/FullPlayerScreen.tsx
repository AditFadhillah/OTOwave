import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Pressable, Text, View } from 'react-native';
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
        <Pressable onPress={() => setSpeedOpen(true)} style={styles.setting}>
          <Text style={styles.settingText}>Speed {rate}x</Text>
        </Pressable>
        <Pressable onPress={toggleShuffle} style={styles.setting}>
          <Text style={styles.settingText}>Shuffle {shuffle ? 'On' : 'Off'}</Text>
        </Pressable>
        <Pressable onPress={() => setRepeatSetting(nextRepeat)} style={styles.setting}>
          <Text style={styles.settingText}>Repeat {repeat === 'playlist' ? 'On' : 'Off'}</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>
        Sleep timer{sleepEndsAt ? ` · ends ${formatTime((sleepEndsAt - Date.now()) / 1000)} from now` : ''}
      </Text>
      <View style={styles.settingsRow}>
        <Pressable onPress={() => setSleepEndsAt(null)} style={styles.setting}>
          <Text style={styles.settingText}>Off</Text>
        </Pressable>
        {SLEEP_OPTIONS_MINUTES.map(minutes => (
          <Pressable
            key={minutes}
            onPress={() => setSleepEndsAt(Date.now() + minutes * 60_000)}
            style={styles.setting}>
            <Text style={styles.settingText}>{minutes} min</Text>
          </Pressable>
        ))}
      </View>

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
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 8,
  },
  setting: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    margin: 4,
  },
  settingText: {
    color: colors.text,
    fontSize: 13,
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
