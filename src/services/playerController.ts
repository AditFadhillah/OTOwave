import TrackPlayer, { State, type Track } from 'react-native-track-player';
import { AudioItem } from '../types/audio';
import { useLibraryStore } from '../store/useLibraryStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlayerStore, RepeatSetting } from '../store/usePlayerStore';

export const JUMP_SECONDS = 10;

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

// The native player only holds the track that is playing; upcoming tracks live in useQueueStore.
async function loadAndPlay(item: AudioItem): Promise<void> {
  const { rate } = usePlayerStore.getState();
  const resumeAt = useLibraryStore.getState().positions[item.id] ?? 0;

  await TrackPlayer.reset();
  await TrackPlayer.add(toTrack(item));
  await TrackPlayer.setRate(rate);
  await TrackPlayer.skip(0, resumeAt);
  await TrackPlayer.play();
}

// Plays one item without changing the queue.
export function playItem(item: AudioItem): Promise<void> {
  return loadAndPlay(item);
}

// Playing a playlist replaces the queue with its tracks, then starts the first one.
export async function playPlaylist(items: AudioItem[], shuffle: boolean): Promise<void> {
  const ordered = shuffle ? shuffleItems(items) : items;
  const [first, ...rest] = ordered;
  if (!first) {
    return;
  }
  useQueueStore.getState().setItems(rest);
  await loadAndPlay(first);
}

function shuffleItems(items: AudioItem[]): AudioItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Starts the next queued track. Returns false when the queue is empty.
export async function playNextFromQueue(): Promise<boolean> {
  const repeatPlaylist = usePlayerStore.getState().repeat === 'playlist';
  const next = useQueueStore.getState().takeNext(repeatPlaylist);
  if (!next) {
    return false;
  }
  await loadAndPlay(next);
  return true;
}

export async function togglePlayPause(): Promise<void> {
  const { state } = await TrackPlayer.getPlaybackState();
  if (state === State.Playing || state === State.Buffering) {
    await TrackPlayer.pause();
    return;
  }
  // Nothing loaded yet: start from the queue.
  if ((await TrackPlayer.getActiveTrackIndex()) === undefined) {
    await playNextFromQueue();
    return;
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

export function setRepeatSetting(repeat: RepeatSetting): void {
  usePlayerStore.getState().setRepeat(repeat);
}

// Shuffling reorders the queue when turned on.
export function toggleShuffle(): void {
  const { shuffle, setShuffle } = usePlayerStore.getState();
  setShuffle(!shuffle);
  if (!shuffle) {
    useQueueStore.getState().shuffle();
  }
}

export function addToQueue(item: AudioItem): void {
  useQueueStore.getState().add(item);
}

// With an empty queue and nothing playing (none loaded, paused, or stopped), "+" plays the tapped track.
// Otherwise it only appends and never touches the running track.
export async function addToQueueOrPlay(item: AudioItem): Promise<void> {
  const queueEmpty = useQueueStore.getState().items.length === 0;
  const { state } = await TrackPlayer.getPlaybackState();
  const isPlaying = state === State.Playing || state === State.Buffering;
  if (queueEmpty && !isPlaying) {
    await playItem(item);
    return;
  }
  addToQueue(item);
}

// Stops playback when the removed item is the one currently loaded.
export async function stopIfCurrent(itemId: string): Promise<void> {
  const active = await TrackPlayer.getActiveTrack();
  if (active?.id === itemId) {
    await TrackPlayer.reset();
  }
}

export function removeFromQueue(index: number): void {
  useQueueStore.getState().removeAt(index);
}

export function clearQueue(): void {
  useQueueStore.getState().clear();
}

// Plays a queued track and takes it out of the queue.
export async function playQueueIndex(index: number): Promise<void> {
  const item = useQueueStore.getState().items[index];
  if (!item) {
    return;
  }
  useQueueStore.getState().removeAt(index);
  await loadAndPlay(item);
}

export function skipToNextItem(): Promise<boolean> {
  return playNextFromQueue();
}

// Only one track is loaded natively, so "previous" restarts the current track.
export function skipToPreviousItem(): Promise<void> {
  return TrackPlayer.seekTo(0);
}
