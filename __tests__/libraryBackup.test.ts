import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { pickDirectory } from '@react-native-documents/picker';
import { exportLibraryBackup, importLibraryBackup } from '../src/services/libraryBackup';
import { refreshMediaLibrary, type ScannedAudio } from '../src/services/mediaLibrary';
import { useUserLibraryStore } from '../src/store/useUserLibraryStore';
import { useLyricsStore } from '../src/store/useLyricsStore';
import { usePlaylistStore } from '../src/store/usePlaylistStore';
import type { AudioItem } from '../src/types/audio';

jest.mock('@react-native-documents/picker', () => ({
  pickDirectory: jest.fn(),
  isErrorWithCode: jest.fn(() => false),
  errorCodes: { OPERATION_CANCELED: 'CANCELLED' },
}));
jest.mock('../src/storage/mmkv', () => ({
  mmkvStateStorage: { getItem: jest.fn(() => null), setItem: jest.fn(), removeItem: jest.fn() },
}));

const hash = 'a'.repeat(64);
const audio: AudioItem = {
  id: 'existing',
  url: 'content://media/1',
  title: 'Edited title',
  artist: 'Artist',
  category: 'podcast',
  duration: 123,
  fingerprint: hash,
};
const scanned: ScannedAudio = {
  uri: 'content://media/99',
  fingerprint: hash,
  title: 'Original',
  artist: 'Artist',
  album: '',
  duration: 123,
  size: 20,
  modified: 1,
  volume: 'external_primary',
  label: 'podcast',
};
const save = jest.fn();
const read = jest.fn();
const nativeScan = jest.fn();
const originalOS = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  NativeModules.AudioExport = { saveLibraryBackup: save, readLibraryBackup: read };
  NativeModules.MediaLibrary = { scan: nativeScan };
  jest.mocked(pickDirectory).mockResolvedValue({ uri: 'content://documents/tree/project' });
  useUserLibraryStore.setState({ items: [audio] });
  useLyricsStore.setState({ lyrics: { existing: 'My lyrics' } });
  usePlaylistStore.setState({ playlists: [{ id: 'playlist', name: 'Favorites', itemIds: ['existing'] }] });
});

afterAll(() => {
  delete NativeModules.AudioExport;
  delete NativeModules.MediaLibrary;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
});

test('backs up metadata and relinks a restored missing track after a scan', async () => {
  useUserLibraryStore.setState({ items: [{ ...audio, updatedAt: 123456 }] });
  await expect(exportLibraryBackup()).resolves.toBe('exported');
  const json: string = save.mock.calls[0][1];
  const backup: unknown = JSON.parse(json);
  expect(backup).toMatchObject({
    tracks: [{ id: 'existing', fingerprint: hash, lyrics: 'My lyrics', updatedAt: 123456 }],
    playlists: [{ id: 'playlist', itemIds: ['existing'] }],
  });
  expect(json).not.toContain('content://media/1');
  useUserLibraryStore.setState({ items: [] });
  useLyricsStore.setState({ lyrics: {} });
  usePlaylistStore.setState({ playlists: [] });
  read.mockResolvedValueOnce(json);
  await expect(importLibraryBackup()).resolves.toBe('imported');
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({ id: 'existing', missing: true, fingerprint: hash, updatedAt: 123456 });
  expect(useLyricsStore.getState().lyrics.existing).toBe('My lyrics');
  expect(usePlaylistStore.getState().playlists[0].itemIds).toEqual(['existing']);
  const permission = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
  nativeScan.mockResolvedValueOnce({ tracks: [scanned], privateHashes: {}, failed: [], volumes: ['external_primary'] });
  await refreshMediaLibrary();
  expect(useUserLibraryStore.getState().items).toHaveLength(1);
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({
    id: 'existing', url: scanned.uri, title: 'Edited title', category: 'podcast', missing: false,
  });
  permission.mockRestore();
});

test('restoring merges playlists and lyrics onto a previously scanned matching file', async () => {
  await exportLibraryBackup();
  const json: string = save.mock.calls[0][1];
  useUserLibraryStore.setState({ items: [{ ...audio, id: 'new-id', title: 'New title' }] });
  useLyricsStore.setState({ lyrics: {} });
  usePlaylistStore.setState({ playlists: [{ id: 'playlist', name: 'Renamed', itemIds: ['other'] }] });
  read.mockResolvedValueOnce(json);
  await importLibraryBackup();
  expect(useUserLibraryStore.getState().items).toHaveLength(1);
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({ id: 'new-id', title: 'Edited title' });
  expect(useLyricsStore.getState().lyrics['new-id']).toBe('My lyrics');
  expect(usePlaylistStore.getState().playlists[0]).toEqual({
    id: 'playlist', name: 'Renamed', itemIds: ['other', 'new-id'],
  });
});

test('new categories survive metadata backup and relinking', async () => {
  useUserLibraryStore.setState({ items: [{ ...audio, category: 'notification' }] });
  await exportLibraryBackup();
  const json: string = save.mock.calls[0][1];
  useUserLibraryStore.setState({ items: [] });
  read.mockResolvedValueOnce(json);
  await importLibraryBackup();
  expect(useUserLibraryStore.getState().items[0].category).toBe('notification');
  const permission = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
  nativeScan.mockResolvedValueOnce({ tracks: [scanned], privateHashes: {}, failed: [], volumes: ['external_primary'] });
  await refreshMediaLibrary();
  expect(useUserLibraryStore.getState().items[0].category).toBe('notification');
  permission.mockRestore();
});

test('rejects unverified or malformed data without modifying the library', async () => {
  useUserLibraryStore.setState({ items: [{ ...audio, fingerprint: undefined }] });
  await expect(exportLibraryBackup()).rejects.toThrow('Refresh');
  expect(save).not.toHaveBeenCalled();
  read.mockResolvedValueOnce('{"version":1,"tracks":[],"playlists":[{"id":"p","name":"x","itemIds":["missing"]}]}');
  const before = useUserLibraryStore.getState().items;
  await expect(importLibraryBackup()).rejects.toThrow('invalid playlist');
  expect(useUserLibraryStore.getState().items).toBe(before);
});
