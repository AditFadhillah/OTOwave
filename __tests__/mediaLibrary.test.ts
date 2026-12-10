import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { reconcileScan, refreshMediaLibrary, type ScannedAudio, type ScanResult } from '../src/services/mediaLibrary';
import { useUserLibraryStore } from '../src/store/useUserLibraryStore';
import type { AudioItem } from '../src/types/audio';

jest.mock('../src/storage/mmkv', () => ({
  mmkvStateStorage: { getItem: jest.fn(() => null), setItem: jest.fn(), removeItem: jest.fn() },
}));

const original: AudioItem = {
  id: 'existing',
  url: 'file:///private/song.mp3',
  title: 'Edited title',
  artist: 'Edited artist',
  category: 'podcast',
  duration: 123,
};
const scanned: ScannedAudio = {
  uri: 'content://media/1',
  fingerprint: 'a'.repeat(64),
  title: 'Original title',
  artist: 'Original artist',
  album: '',
  duration: 100,
  size: 20,
  modified: 1,
  volume: 'external_primary',
  label: 'music',
};
const scan: ScanResult = {
  tracks: [scanned],
  privateHashes: { [original.url]: scanned.fingerprint },
  failed: [],
  volumes: ['external_primary'],
};

test('links a verified copy without changing its ID, edits, or private file', () => {
  const result = reconcileScan([original], scan);
  expect(result.items).toHaveLength(1);
  expect(result.items[0]).toMatchObject({
    id: 'existing',
    url: scanned.uri,
    privateUrl: original.url,
    title: 'Edited title',
    artist: 'Edited artist',
    category: 'podcast',
    media: { fingerprint: scanned.fingerprint, label: 'music' },
  });
  expect(reconcileScan(result.items, scan).items).toHaveLength(1);
});

test('new tracks use detected categories, unknown files default to music, and rescans preserve edits', () => {
  const first = reconcileScan([], { ...scan, tracks: [{ ...scanned, label: 'notification' }] }).items;
  expect(first[0].category).toBe('notification');
  const edited = [{ ...first[0], category: 'recording' as const }];
  expect(reconcileScan(edited, scan).items[0].category).toBe('recording');
  expect(reconcileScan([], { ...scan, tracks: [{ ...scanned, label: 'other' }] }).items[0].category).toBe('music');
});

test('hides missing files only after a complete scan of their mounted volume and relinks them by fingerprint', () => {
  const linked = reconcileScan([original], scan).items;
  const partial = { ...scan, tracks: [], failed: ['unreadable'] };
  expect(reconcileScan(linked, partial).items[0].missing).toBe(false);
  expect(reconcileScan(linked, { ...scan, tracks: [], volumes: [] }).items[0].missing).toBe(false);
  const missing = reconcileScan(linked, { ...scan, tracks: [] }).items;
  expect(missing[0].missing).toBe(true);
  const moved = { ...scanned, uri: 'content://media/99' };
  const restored = reconcileScan(missing, { ...scan, tracks: [moved] }).items;
  expect(restored[0]).toMatchObject({ id: original.id, url: moved.uri, missing: false });
});

test('does not guess between multiple existing copies or add duplicate scanned copies', () => {
  const duplicate = { ...original, id: 'duplicate', url: 'file:///private/duplicate.mp3' };
  const ambiguous = reconcileScan([original, duplicate], {
    ...scan,
    privateHashes: { [original.url]: scanned.fingerprint, [duplicate.url]: scanned.fingerprint },
  });
  expect(ambiguous.ambiguous).toBe(1);
  expect(ambiguous.items.map(item => item.url)).toEqual([original.url, duplicate.url]);
  const duplicateScan = reconcileScan([], { ...scan, tracks: [scanned, { ...scanned, uri: 'content://media/2' }] });
  expect(duplicateScan.items).toHaveLength(1);
});

test('denied permission leaves the library untouched', async () => {
  const os = Platform.OS;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);
  useUserLibraryStore.setState({ items: [original] });
  const before = useUserLibraryStore.getState().items;
  NativeModules.MediaLibrary = { scan: jest.fn() };
  await expect(refreshMediaLibrary()).rejects.toThrow('permission');
  expect(useUserLibraryStore.getState().items).toBe(before);
  expect(NativeModules.MediaLibrary.scan).not.toHaveBeenCalled();
  request.mockRestore();
  delete NativeModules.MediaLibrary;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
});

test('a concurrent library edit prevents applying a stale scan', async () => {
  const os = Platform.OS;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
  useUserLibraryStore.setState({ items: [original] });
  NativeModules.MediaLibrary = {
    scan: jest.fn(async () => {
      useUserLibraryStore.setState({ items: [{ ...original, title: 'New edit' }] });
      return scan;
    }),
  };
  await expect(refreshMediaLibrary()).rejects.toThrow('library changed');
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({ title: 'New edit', url: original.url });
  request.mockRestore();
  delete NativeModules.MediaLibrary;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
});
