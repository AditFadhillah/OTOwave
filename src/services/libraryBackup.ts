import { chooseBackupFolder, getBackupModule } from './duvetExport';
import { useLyricsStore } from '../store/useLyricsStore';
import { usePlaylistStore, type Playlist } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import type { AudioItem, Chapter } from '../types/audio';
import { isAudioCategory } from '../types/audio';

type SavedTrack = Pick<AudioItem, 'id' | 'title' | 'artist' | 'album' | 'category' | 'duration' | 'startAt' | 'chapters' | 'updatedAt'> & {
  fingerprint: string;
  lyrics: string | null;
};

interface LibraryBackup {
  version: 1;
  tracks: SavedTrack[];
  playlists: Playlist[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 &&
    !['__proto__', 'constructor', 'prototype'].includes(value);
}

function parseBackup(text: string): LibraryBackup {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.tracks) || !Array.isArray(data.playlists)) {
    throw new Error('The library backup has an invalid or unsupported format.');
  }
  const tracks: SavedTrack[] = [];
  const trackIds = new Set<string>();
  const fingerprints = new Set<string>();
  for (const track of data.tracks) {
    if (!isRecord(track) || !validId(track.id) || typeof track.title !== 'string' ||
        typeof track.artist !== 'string' || (track.album !== undefined && typeof track.album !== 'string') ||
        !isAudioCategory(track.category) ||
        typeof track.duration !== 'number' || !Number.isFinite(track.duration) || track.duration < 0 ||
        (track.updatedAt !== undefined && (typeof track.updatedAt !== 'number' || !Number.isFinite(track.updatedAt) || track.updatedAt < 0)) ||
        (track.startAt !== undefined && (typeof track.startAt !== 'number' || !Number.isFinite(track.startAt) || track.startAt < 0)) ||
        typeof track.fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(track.fingerprint) ||
        (track.lyrics !== null && typeof track.lyrics !== 'string') ||
        trackIds.has(track.id) || fingerprints.has(track.fingerprint)) {
      throw new Error('The library backup contains invalid or ambiguous track details.');
    }
    let chapters: Chapter[] | undefined;
    if (track.chapters !== undefined) {
      if (!Array.isArray(track.chapters)) {
        throw new Error('The library backup contains invalid chapters.');
      }
      chapters = track.chapters.map(chapter => {
        if (!isRecord(chapter) || !validId(chapter.id) || typeof chapter.title !== 'string' ||
            typeof chapter.startTime !== 'number' || !Number.isFinite(chapter.startTime) ||
            typeof chapter.endTime !== 'number' || !Number.isFinite(chapter.endTime) ||
            chapter.startTime < 0 || chapter.endTime < chapter.startTime) {
          throw new Error('The library backup contains invalid chapters.');
        }
        return { id: chapter.id, title: chapter.title, startTime: chapter.startTime, endTime: chapter.endTime };
      });
    }
    tracks.push({
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album,
      category: track.category,
      duration: track.duration,
      ...(track.updatedAt !== undefined ? { updatedAt: track.updatedAt } : {}),
      startAt: track.startAt,
      chapters,
      fingerprint: track.fingerprint,
      lyrics: track.lyrics,
    });
    trackIds.add(track.id);
    fingerprints.add(track.fingerprint);
  }
  const playlists: Playlist[] = [];
  const playlistIds = new Set<string>();
  for (const playlist of data.playlists) {
    if (!isRecord(playlist) || !validId(playlist.id) || typeof playlist.name !== 'string' ||
        !Array.isArray(playlist.itemIds) || playlist.itemIds.some(id => !validId(id) || !trackIds.has(id)) ||
        playlistIds.has(playlist.id)) {
      throw new Error('The library backup contains invalid playlist details.');
    }
    playlists.push({ id: playlist.id, name: playlist.name, itemIds: playlist.itemIds });
    playlistIds.add(playlist.id);
  }
  return { version: 1, tracks, playlists };
}

export async function exportLibraryBackup(): Promise<'exported' | 'cancelled'> {
  const module = getBackupModule();
  const lyrics = useLyricsStore.getState().lyrics;
  const tracks = useUserLibraryStore.getState().items.map(item => ({
    id: item.id,
    title: item.title,
    artist: item.artist,
    album: item.album,
    category: item.category,
    duration: item.duration,
    updatedAt: item.updatedAt,
    startAt: item.startAt,
    chapters: item.chapters,
    fingerprint: item.fingerprint ?? item.media?.fingerprint,
    lyrics: lyrics[item.id] ?? null,
  }));
  const text = JSON.stringify({ version: 1, tracks, playlists: usePlaylistStore.getState().playlists });
  try {
    parseBackup(text);
  } catch (error) {
    throw new Error('Could not prepare the backup. Refresh the library and resolve unreadable or duplicate tracks first.', { cause: error });
  }
  const folder = await chooseBackupFolder();
  if (!folder) {
    return 'cancelled';
  }
  await module.saveLibraryBackup(folder, text);
  return 'exported';
}

export async function importLibraryBackup(): Promise<'imported' | 'cancelled'> {
  const module = getBackupModule();
  const folder = await chooseBackupFolder();
  if (!folder) {
    return 'cancelled';
  }
  const backup = parseBackup(await module.readLibraryBackup(folder));
  const items = [...useUserLibraryStore.getState().items];
  const mapping = new Map<string, string>();
  const indicesById = new Map(items.map((item, index) => [item.id, index]));
  const indicesByFingerprint = new Map<string, number[]>();
  items.forEach((item, index) => {
    const fingerprint = item.fingerprint ?? item.media?.fingerprint;
    if (fingerprint) {
      const indices = indicesByFingerprint.get(fingerprint) ?? [];
      indices.push(index);
      indicesByFingerprint.set(fingerprint, indices);
    }
  });
  const restoredLyrics: { id: string; text: string }[] = [];
  for (const saved of backup.tracks) {
    const sameIdIndex = indicesById.get(saved.id);
    const sameId = sameIdIndex === undefined ? undefined : items[sameIdIndex];
    if (sameId && (sameId.fingerprint ?? sameId.media?.fingerprint) !== saved.fingerprint) {
      throw new Error(`The ID for ${saved.title} belongs to a different or unverified track. Refresh before importing.`);
    }
    const matches = indicesByFingerprint.get(saved.fingerprint) ?? [];
    if (matches.length > 1) {
      throw new Error(`More than one track matches ${saved.title}. Resolve duplicates before importing.`);
    }
    const existingIndex = matches[0];
    const existing = existingIndex === undefined ? undefined : items[existingIndex];
    const id = existing?.id ?? saved.id;
    const { lyrics, ...metadata } = saved;
    const restored: AudioItem = {
      ...existing,
      ...metadata,
      id,
      url: existing?.url ?? `missing://${saved.fingerprint}`,
      missing: existing ? existing.missing : true,
    };
    if (existing) {
      items[existingIndex] = restored;
    } else {
      items.push(restored);
      indicesById.set(id, items.length - 1);
      indicesByFingerprint.set(saved.fingerprint, [items.length - 1]);
    }
    mapping.set(saved.id, id);
    if (lyrics !== null) {
      restoredLyrics.push({ id, text: lyrics });
    }
  }
  const playlists = [...usePlaylistStore.getState().playlists];
  for (const saved of backup.playlists) {
    const itemIds = saved.itemIds.map(id => {
      const target = mapping.get(id);
      if (!target) {
        throw new Error('The backup references a missing track.');
      }
      return target;
    });
    const index = playlists.findIndex(playlist => playlist.id === saved.id);
    if (index < 0) {
      playlists.push({ ...saved, itemIds });
    } else {
      playlists[index] = {
        ...playlists[index],
        itemIds: Array.from(new Set([...playlists[index].itemIds, ...itemIds])),
      };
    }
  }
  useUserLibraryStore.setState({ items });
  for (const entry of restoredLyrics) {
    useLyricsStore.getState().setLyrics(entry.id, entry.text);
  }
  usePlaylistStore.setState({ playlists });
  return 'imported';
}
