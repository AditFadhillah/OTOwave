import { errorCodes, isErrorWithCode, keepLocalCopy, pickDirectory } from '@react-native-documents/picker';
import { NativeModules, Platform } from 'react-native';
import { useLyricsStore } from '../store/useLyricsStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import type { AudioItem } from '../types/audio';

export interface AudioExportModule {
  exportDuvet: (directory: string, source: string, metadata: string) => Promise<'exported' | 'exists'>;
  readDuvetBackup: (directory: string) => Promise<{ json: string; audioUri: string }>;
  verifyDuvetAudio: (source: string, expectedHash: string) => Promise<void>;
  saveLibraryBackup: (directory: string, metadata: string) => Promise<void>;
  readLibraryBackup: (directory: string) => Promise<string>;
}

interface Backup {
  version: 1;
  audioFile: string;
  sha256: string;
  track: Omit<AudioItem, 'url' | 'artwork' | 'chapters'>;
  lyrics: string | null;
  playlists: { id: string; name: string }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseBackup(text: string): Backup {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || data.version !== 1 || !isRecord(data.track) ||
      typeof data.audioFile !== 'string' || !/^Duvet - Boa\.[a-z0-9]{1,10}$/.test(data.audioFile) ||
      typeof data.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(data.sha256) ||
      (typeof data.lyrics !== 'string' && data.lyrics !== null) || !Array.isArray(data.playlists)) {
    throw new Error('The backup JSON has an invalid or unsupported format.');
  }
  const track = data.track;
  if (typeof track.id !== 'string' || !track.id.trim() ||
      ['__proto__', 'prototype', 'constructor'].includes(track.id) ||
      typeof track.title !== 'string' || !track.title.trim() ||
      typeof track.artist !== 'string' ||
      (track.category !== 'music' && track.category !== 'podcast' && track.category !== 'audiobook') ||
      typeof track.duration !== 'number' || !Number.isFinite(track.duration) || track.duration < 0 ||
      (track.album !== undefined && typeof track.album !== 'string') ||
      (track.startAt !== undefined && (typeof track.startAt !== 'number' ||
        !Number.isFinite(track.startAt) || track.startAt < 0))) {
    throw new Error('The backup contains invalid track details.');
  }
  const playlists: Backup['playlists'] = [];
  for (const playlist of data.playlists) {
    if (!isRecord(playlist) || typeof playlist.id !== 'string' || !playlist.id.trim() ||
        typeof playlist.name !== 'string' || !playlist.name.trim() ||
        playlists.some(existing => existing.id === playlist.id)) {
      throw new Error('The backup contains invalid playlist details.');
    }
    playlists.push({ id: playlist.id, name: playlist.name });
  }
  return {
    version: 1,
    audioFile: data.audioFile,
    sha256: data.sha256,
    track: {
      id: track.id,
      title: track.title,
      artist: track.artist,
      category: track.category,
      duration: track.duration,
      album: track.album,
      startAt: track.startAt,
    },
    lyrics: data.lyrics,
    playlists,
  };
}

function matchesDuvet(item: AudioItem): boolean {
  const artist = item.artist.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  return /\bduvet\b/i.test(item.title) && (!artist || /\bboa\b/i.test(artist));
}

export function getBackupModule(): AudioExportModule {
  if (Platform.OS !== 'android') {
    throw new Error('Audio backup is currently available only on Android.');
  }
  const module: AudioExportModule | undefined = NativeModules.AudioExport;
  if (!module) {
    throw new Error('Audio backup is unavailable. Rebuild the Android app and try again.');
  }
  return module;
}

export async function chooseBackupFolder(): Promise<string | null> {
  try {
    return (await pickDirectory({ requestLongTermAccess: false })).uri;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
      return null;
    }
    throw error;
  }
}

export async function exportDuvet(items: AudioItem[]): Promise<'exported' | 'exists' | 'cancelled'> {
  const module = getBackupModule();
  const matches = items.filter(matchesDuvet);
  if (matches.length === 0) {
    throw new Error('Duvet by Bôa was not found in your library. Check its title and artist.');
  }
  if (matches.length > 1) {
    throw new Error('More than one matching Duvet track was found. Give the other tracks distinct titles before exporting.');
  }
  const item = matches[0];
  const directory = await chooseBackupFolder();
  if (!directory) {
    return 'cancelled';
  }
  const metadata = JSON.stringify({
    version: 1,
    track: {
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album,
      category: item.category,
      duration: item.duration,
      startAt: item.startAt,
    },
    lyrics: useLyricsStore.getState().lyrics[item.id] ?? null,
    playlists: usePlaylistStore.getState().playlists
      .filter(playlist => playlist.itemIds.includes(item.id))
      .map(({ id, name }) => ({ id, name })),
  });
  return module.exportDuvet(directory, item.url, metadata);
}

export async function importDuvet(): Promise<'imported' | 'cancelled'> {
  const module = getBackupModule();
  const directory = await chooseBackupFolder();
  if (!directory) {
    return 'cancelled';
  }
  const result = await module.readDuvetBackup(directory);
  const backup = parseBackup(result.json);
  const items = useUserLibraryStore.getState().items;
  const byId = items.find(item => item.id === backup.track.id);
  const matches = byId ? [byId] : items.filter(matchesDuvet);
  if (matches.length > 1) {
    throw new Error('More than one Duvet track is in your library. Resolve the duplicates before importing.');
  }
  const existing = matches[0];
  const id = existing?.id ?? backup.track.id;
  const extension = backup.audioFile.substring(backup.audioFile.lastIndexOf('.') + 1);
  const copies = await keepLocalCopy({
    files: [{ uri: result.audioUri, fileName: `duvet-restore-${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}` }],
    destination: 'documentDirectory',
  });
  const copy = copies[0];
  if (!copy || copy.status !== 'success') {
    throw new Error(copy?.status === 'error' ? copy.copyError : 'Could not copy the backup audio.');
  }
  await module.verifyDuvetAudio(copy.localUri, backup.sha256);
  const restored: AudioItem = {
    ...existing,
    ...backup.track,
    id,
    url: copy.localUri,
    media: undefined,
    privateUrl: undefined,
    fingerprint: backup.sha256,
    missing: false,
  };
  useUserLibraryStore.setState(state => ({
    items: existing
      ? state.items.map(item => item.id === id ? restored : item)
      : [...state.items, restored],
  }));
  if (backup.lyrics !== null) {
    useLyricsStore.getState().setLyrics(id, backup.lyrics);
  }
  usePlaylistStore.setState(state => {
    const playlists = [...state.playlists];
    for (const saved of backup.playlists) {
      const index = playlists.findIndex(playlist => playlist.id === saved.id);
      if (index < 0) {
        playlists.push({ ...saved, itemIds: [id] });
      } else if (!playlists[index].itemIds.includes(id)) {
        playlists[index] = { ...playlists[index], itemIds: [...playlists[index].itemIds, id] };
      }
    }
    return { playlists };
  });
  return 'imported';
}
