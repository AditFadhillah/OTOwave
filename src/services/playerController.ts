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
  playlist: RepeatMode.Queue,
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

// Plays only this item. The queue is never built from a list; it is only
// changed by addToQueue (the "+" button).
export async function playItem(item: AudioItem): Promise<void> {
  const { rate, repeat } = usePlayerStore.getState();
  const resumeAt = useLibraryStore.getState().positions[item.id] ?? 0;

  await TrackPlayer.reset();
  await TrackPlayer.add(toTrack(item));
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
