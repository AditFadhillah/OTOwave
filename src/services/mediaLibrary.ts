import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import type { AudioItem, AudioLabel } from '../types/audio';

export interface ScannedAudio {
  uri: string;
  fingerprint: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  size: number;
  modified: number;
  volume: string;
  label: AudioLabel;
}

export interface ScanResult {
  tracks: ScannedAudio[];
  privateHashes: Record<string, string>;
  failed: string[];
  volumes: string[];
}

interface MediaLibraryModule {
  scan: (privateFiles: string[]) => Promise<ScanResult>;
  artwork: (url: string, modified: number) => Promise<string | null>;
}

export function reconcileScan(items: AudioItem[], scan: ScanResult): { items: AudioItem[]; ambiguous: number } {
  const updated = items.map(item => ({
    ...item,
    fingerprint: item.fingerprint ?? scan.privateHashes[item.privateUrl ?? item.url],
  }));
  const matchedIds = new Set<string>();
  const grouped = new Map<string, ScannedAudio[]>();
  const indicesByFingerprint = new Map<string, number[]>();
  const ids = new Set(items.map(item => item.id));
  let ambiguous = 0;
  updated.forEach((item, index) => {
    const fingerprints = new Set([
      item.media?.fingerprint,
      item.fingerprint,
      scan.privateHashes[item.privateUrl ?? item.url],
    ].filter((value): value is string => Boolean(value)));
    fingerprints.forEach(fingerprint => {
      const indices = indicesByFingerprint.get(fingerprint) ?? [];
      indices.push(index);
      indicesByFingerprint.set(fingerprint, indices);
    });
  });
  for (const track of scan.tracks) {
    const group = grouped.get(track.fingerprint) ?? [];
    group.push(track);
    grouped.set(track.fingerprint, group);
  }
  for (const [fingerprint, group] of grouped) {
    const indices = indicesByFingerprint.get(fingerprint) ?? [];
    if (indices.length > 1) {
      ambiguous++;
      indices.forEach(index => matchedIds.add(updated[index].id));
      continue;
    }
    const index = indices[0];
    const existing = index === undefined ? undefined : updated[index];
    const track = group.find(candidate => candidate.uri === existing?.media?.uri) ?? group[0];
    const media = {
      uri: track.uri,
      fingerprint,
      volume: track.volume,
      modified: track.modified,
      label: track.label,
    };
    if (existing) {
      matchedIds.add(existing.id);
      updated[index] = {
        ...existing,
        url: track.uri,
        privateUrl: existing.privateUrl ?? (existing.url.startsWith('file:') ? existing.url : undefined),
        media,
        fingerprint,
        missing: false,
      };
    } else {
      const id = `media-${fingerprint}`;
      if (ids.has(id)) {
        ambiguous++;
        continue;
      }
      updated.push({
        id,
        url: track.uri,
        title: track.title || 'Untitled',
        artist: track.artist,
        album: track.album || undefined,
        duration: track.duration,
        category: track.label === 'other' ? 'music' : track.label,
        media,
        fingerprint,
      });
      matchedIds.add(id);
      ids.add(id);
    }
  }
  if (scan.failed.length === 0) {
    for (let index = 0; index < updated.length; index++) {
      const item = updated[index];
      if (item.media && scan.volumes.includes(item.media.volume) && !matchedIds.has(item.id)) {
        updated[index] = { ...item, missing: true };
      }
    }
  }
  return { items: updated, ambiguous };
}

export async function refreshMediaLibrary(): Promise<{ failed: number; ambiguous: number }> {
  if (Platform.OS !== 'android') {
    throw new Error('Scanning the phone library is currently available only on Android.');
  }
  const permission = Number(Platform.Version) >= 33
    ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
    : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
  const granted = await PermissionsAndroid.request(permission);
  if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error(granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      ? 'Audio permission is disabled. Enable it in Android Settings, then refresh. Existing data was kept.'
      : 'Audio permission is required to refresh. Existing tracks and data were kept.');
  }
  const module: MediaLibraryModule | undefined = NativeModules.MediaLibrary;
  if (!module) {
    throw new Error('Audio scanning is unavailable. Rebuild the Android app and try again.');
  }
  const before = useUserLibraryStore.getState().items;
  const privateFiles = Array.from(new Set(before
    .filter(item => !item.fingerprint && !item.media?.fingerprint)
    .map(item => item.privateUrl ?? item.url)
    .filter(url => url.startsWith('file:'))));
  const result = await module.scan(privateFiles);
  if (useUserLibraryStore.getState().items !== before) {
    throw new Error('The library changed during the scan. No changes were applied; please refresh again.');
  }
  const merged = reconcileScan(before, result);
  useUserLibraryStore.setState({ items: merged.items });
  return { failed: result.failed.length, ambiguous: merged.ambiguous };
}

export async function getEmbeddedArtwork(item: AudioItem): Promise<string | null> {
  if (Platform.OS !== 'android') {
    return null;
  }
  const module: MediaLibraryModule | undefined = NativeModules.MediaLibrary;
  if (!module) {
    throw new Error('Embedded artwork is unavailable. Rebuild the Android app and try again.');
  }
  return module.artwork(item.url, item.media?.modified ?? 0);
}
