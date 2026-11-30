import TrackPlayer, { RepeatMode, State, type Track } from 'react-native-track-player';
import { AudioItem } from '../types/audio';
import { useLibraryStore } from '../store/useLibraryStore';
import { useQueueStore } from '../store/useQueueStore';
import { RepeatSetting, usePlayerStore } from '../store/usePlayerStore';

export const JUMP_SECONDS = 10;

export async function refreshQueue(): Promise<void> {
  useQueueStore.getState().setTracks(await TrackPlayer.getQueue());
}


const REPEAT_MODES: Record<RepeatSetting, RepeatMode> = {
  off: RepeatMode.Off,
  queue: RepeatMode.Queue,
  track: RepeatMode.Track,
};

function toTrack(item: AudioItem): Track {
  return {
    id: item.id,
    url: item.url,
    title: item.title,
    artist: item.artist,
    album: item.album,
    artwork: item.artwork,
    duration: item.duration > 0 ? item.duration : undefined,
  };
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Shuffle applies when the queue is built, not mid-playback.
export async function playItems(
  items: AudioItem[],
  startIndex: number,
): Promise<void> {
  const start = items[startIndex];
  if (!start) {
    return;
  }

  const { rate, shuffle, repeat } = usePlayerStore.getState();
  const queue = shuffle
    ? [start, ...shuffled(items.filter((_, i) => i !== startIndex))]
    : items.slice(startIndex);
  const resumeAt = useLibraryStore.getState().positions[start.id] ?? 0;

  await TrackPlayer.reset();
  await TrackPlayer.add(queue.map(toTrack));
  await TrackPlayer.setRate(rate);
  await TrackPlayer.setRepeatMode(REPEAT_MODES[repeat]);
  await TrackPlayer.skip(0, resumeAt);
  await TrackPlayer.play();
  await refreshQueue();
}

export async function togglePlayPause(): Promise<void> {
  const { state } = await TrackPlayer.getPlaybackState();
  if (state === State.Playing || state === State.Buffering) {
    await TrackPlayer.pause();
    return;
  }
  // Queued tracks exist but none is active yet (e.g. after adding from idle).
  if ((await TrackPlayer.getActiveTrackIndex()) === undefined) {
    if ((await TrackPlayer.getQueue()).length === 0) {
      return;
    }
    await TrackPlayer.skip(0);
  }
  await TrackPlayer.play();
}


export function jumpBy(seconds: number): Promise<void> {
  return TrackPlayer.seekBy(seconds);
}

export async function setPlaybackRate(rate: number): Promise<void> {
  usePlayerStore.getState().setRate(rate);
  await TrackPlayer.setRate(rate);
}

export async function setRepeatSetting(repeat: RepeatSetting): Promise<void> {
  usePlayerStore.getState().setRepeat(repeat);
  await TrackPlayer.setRepeatMode(REPEAT_MODES[repeat]);
}

export async function addToQueue(item: AudioItem): Promise<void> {
  await TrackPlayer.add(toTrack(item));
  await refreshQueue();
}

export async function removeFromQueue(index: number): Promise<void> {
  await TrackPlayer.remove(index);
  await refreshQueue();
}

export async function clearQueue(): Promise<void> {
  await TrackPlayer.reset();
  await refreshQueue();
}

export async function playQueueIndex(index: number): Promise<void> {
  await TrackPlayer.skip(index);
  await TrackPlayer.play();
}


export async function skipToNextItem(): Promise<void> {
  const [index, queue] = await Promise.all([
    TrackPlayer.getActiveTrackIndex(),
    TrackPlayer.getQueue(),
  ]);
  if (index !== undefined && index < queue.length - 1) {
    await TrackPlayer.skipToNext();
  }
}

export async function skipToPreviousItem(): Promise<void> {
  const index = await TrackPlayer.getActiveTrackIndex();
  if (index !== undefined && index > 0) {
    await TrackPlayer.skipToPrevious();
  } else {
    await TrackPlayer.seekTo(0);
  }
}
