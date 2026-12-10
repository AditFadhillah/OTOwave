import TrackPlayer, { State, type Track } from 'react-native-track-player';
import { AudioItem } from '../types/audio';
import { resumesPlayback } from '../types/audio';
import { useLibraryStore } from '../store/useLibraryStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlayerStore, RepeatSetting } from '../store/usePlayerStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useRecentStore, type RecentEntry } from '../store/useRecentStore';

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
async function loadAndPlay(item: AudioItem, recent?: RecentEntry): Promise<void> {
  const { rate } = usePlayerStore.getState();
  const currentItem = useUserLibraryStore.getState().items.find(i => i.id === item.id) ?? item;
  if (currentItem.missing) {
    throw new Error('This audio file is no longer available.');
  }
  const { category } = currentItem;
  const resumeAt = resumesPlayback(category)
    ? useLibraryStore.getState().positions[item.id] ?? 0
    : 0;
  const startAt = Math.max(currentItem.startAt ?? 0, resumeAt);

  await TrackPlayer.reset();
  await TrackPlayer.add(toTrack(currentItem));
  await TrackPlayer.setRate(rate);
  await TrackPlayer.skip(0, startAt);
  await TrackPlayer.play();
  useHistoryStore.getState().push(item.id);
  useRecentStore.getState().record(recent ?? { type: 'track', id: item.id });
}

// Plays one item without changing the queue.
export function playItem(item: AudioItem): Promise<void> {
  useQueueStore.getState().setPlaylist(null);
  return loadAndPlay(item);
}

// Playing a playlist replaces the queue but keeps the playlist intact.
export async function playPlaylist(
  playlistId: string,
  items: AudioItem[],
  shuffle: boolean,
  startId?: string,
): Promise<void> {
  let ordered = shuffle ? shuffleItems(items) : items;
  const first = startId ? ordered.find(item => item.id === startId) : ordered[0];
  if (!first) {
    return;
  }
  if (shuffle && startId) {
    ordered = [first, ...ordered.filter(item => item.id !== startId)];
  }
  useQueueStore.getState().clear();
  useQueueStore.getState().setPlaylist({
    id: playlistId,
    order: ordered.map(item => item.id),
    currentId: first.id,
  });
  usePlayerStore.getState().setShuffle(shuffle);
  await loadAndPlay(first, { type: 'playlist', id: playlistId });
}

function shuffleItems<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Plays queued tracks first, then advances the active playlist.
export async function playNextFromQueue(): Promise<boolean> {
  const repeatPlaylist = usePlayerStore.getState().repeat === 'playlist';
  const { playlist } = useQueueStore.getState();
  let next = useQueueStore.getState().takeNext(playlist ? false : repeatPlaylist);
  while (next) {
    const current = useUserLibraryStore.getState().items.find(item => item.id === next?.id);
    if (!current?.missing) {
      await loadAndPlay(current ?? next);
      return true;
    }
    useQueueStore.getState().removeById(next.id);
    next = useQueueStore.getState().takeNext(playlist ? false : repeatPlaylist);
  }
  if (!playlist) {
    return false;
  }
  const saved = usePlaylistStore.getState().playlists.find(p => p.id === playlist.id);
  if (!saved) {
    useQueueStore.getState().setPlaylist(null);
    return false;
  }
  const order = [
    ...playlist.order,
    ...saved.itemIds.filter(id => !playlist.order.includes(id)),
  ];
  const available = useUserLibraryStore.getState().items;
  const start = order.indexOf(playlist.currentId);
  const candidates = order.slice(start + 1);
  if (repeatPlaylist) {
    candidates.push(...order.slice(0, start + 1));
  }
  const nextId = candidates.find(id =>
    saved.itemIds.includes(id) && available.some(item => item.id === id && !item.missing),
  );
  const item = available.find(i => i.id === nextId);
  if (!item) {
    return false;
  }
  useQueueStore.getState().setPlaylist({ ...playlist, order, currentId: item.id });
  await loadAndPlay(item, { type: 'playlist', id: playlist.id });
  return true;
}

export async function playPlaylistItem(itemId: string): Promise<void> {
  const playlist = useQueueStore.getState().playlist;
  const saved = usePlaylistStore.getState().playlists.find(p => p.id === playlist?.id);
  const item = useUserLibraryStore.getState().items.find(i => i.id === itemId);
  if (!playlist || !saved?.itemIds.includes(itemId) || !item || item.missing) {
    return;
  }
  const order = playlist.order.includes(itemId)
    ? playlist.order
    : [...playlist.order, itemId];
  useQueueStore.getState().setPlaylist({ ...playlist, order, currentId: itemId });
  await loadAndPlay(item, { type: 'playlist', id: playlist.id });
}

export async function togglePlayPause(): Promise<void> {
  const { state } = await TrackPlayer.getPlaybackState();
  if (state === State.Playing || state === State.Buffering) {
    await TrackPlayer.pause();
    return;
  }
  // Restore the active playlist track if the native player has been reset.
  if ((await TrackPlayer.getActiveTrackIndex()) === undefined) {
    const playlist = useQueueStore.getState().playlist;
    const saved = usePlaylistStore.getState().playlists.find(p => p.id === playlist?.id);
    const current = useUserLibraryStore.getState().items.find(i => i.id === playlist?.currentId);
    if (playlist && saved?.itemIds.includes(playlist.currentId) && current && !current.missing) {
      await loadAndPlay(current, { type: 'playlist', id: playlist.id });
      return;
    }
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
  const playlist = useQueueStore.getState().playlist;
  if (playlist) {
    const saved = usePlaylistStore.getState().playlists.find(p => p.id === playlist.id);
    if (saved) {
      const order = [
        ...playlist.order.filter(id => saved.itemIds.includes(id)),
        ...saved.itemIds.filter(id => !playlist.order.includes(id)),
      ];
      const currentIndex = order.indexOf(playlist.currentId);
      const nextOrder = !shuffle
        ? [...order.slice(0, currentIndex + 1), ...shuffleItems(order.slice(currentIndex + 1))]
        : saved.itemIds;
      useQueueStore.getState().setPlaylist({ ...playlist, order: nextOrder });
    }
  } else if (!shuffle) {
    useQueueStore.getState().shuffle();
  }
}

export function addToQueue(item: AudioItem): void {
  useQueueStore.getState().add(item);
}

// With an empty queue and nothing playing (none loaded, paused, or stopped), "+" plays the tapped track.
// Otherwise it only appends and never touches the running track.
export async function addToQueueOrPlay(item: AudioItem): Promise<void> {
  const { items, playlist } = useQueueStore.getState();
  const queueEmpty = items.length === 0 && !playlist;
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

const RESTART_THRESHOLD_SECONDS = 3;

// Restarts the track when it has played a while; otherwise plays the previous track from history.
export async function skipToPreviousItem(): Promise<void> {
  const { position } = await TrackPlayer.getProgress();
  const library = useUserLibraryStore.getState().items;
  const hasPrevious = useHistoryStore.getState().ids.slice(1).some(id => library.some(i => i.id === id && !i.missing));
  if (position > RESTART_THRESHOLD_SECONDS || !hasPrevious) {
    await TrackPlayer.seekTo(0);
    return;
  }
  const previousId = useHistoryStore.getState().popPrevious(id => library.some(i => i.id === id && !i.missing));
  const item = library.find(i => i.id === previousId);
  if (!item) {
    await TrackPlayer.seekTo(0);
    return;
  }
  const playlist = useQueueStore.getState().playlist;
  if (playlist?.order.includes(item.id)) {
    useQueueStore.getState().setPlaylist({ ...playlist, currentId: item.id });
  }
  await loadAndPlay(item, playlist?.order.includes(item.id) ? { type: 'playlist', id: playlist.id } : undefined);
}
