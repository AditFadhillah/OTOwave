import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Alert, Modal, NativeModules, Platform, Text } from 'react-native';
import { isErrorWithCode, keepLocalCopy, pickDirectory } from '@react-native-documents/picker';
import { HomeOptions } from '../src/components/HomeOptions';
import * as duvetExport from '../src/services/duvetExport';
import * as libraryBackup from '../src/services/libraryBackup';
import * as mediaLibrary from '../src/services/mediaLibrary';
import { useUserLibraryStore } from '../src/store/useUserLibraryStore';
import { useLyricsStore } from '../src/store/useLyricsStore';
import { usePlaylistStore } from '../src/store/usePlaylistStore';
import type { AudioItem } from '../src/types/audio';

jest.mock('@react-native-documents/picker', () => ({
  pickDirectory: jest.fn(),
  keepLocalCopy: jest.fn(),
  isErrorWithCode: jest.fn(),
  errorCodes: { OPERATION_CANCELED: 'CANCELLED' },
}));

jest.mock('../src/storage/mmkv', () => ({
  mmkvStateStorage: { getItem: jest.fn(() => null), setItem: jest.fn(), removeItem: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const duvet: AudioItem = {
  id: 'duvet',
  url: 'file:///private/imported.mp3',
  title: 'Duvet',
  artist: 'Bôa',
  category: 'music',
  duration: 0,
};
const nativeExport = jest.fn();
const nativeRead = jest.fn();
const nativeVerify = jest.fn();
const originalOS = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  NativeModules.AudioExport = { exportDuvet: nativeExport, readDuvetBackup: nativeRead, verifyDuvetAudio: nativeVerify };
  nativeVerify.mockResolvedValue(undefined);
  jest.mocked(pickDirectory).mockResolvedValue({ uri: 'content://documents/tree/chosen' });
  jest.mocked(keepLocalCopy).mockResolvedValue([{
    status: 'success',
    sourceUri: 'content://documents/audio',
    localUri: 'file:///private/restored.mp3',
  }]);
  useUserLibraryStore.setState({ items: [duvet] });
  useLyricsStore.setState({ lyrics: {} });
  usePlaylistStore.setState({ playlists: [] });
});

afterAll(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
  delete NativeModules.AudioExport;
});

test.each(['exported', 'exists'] as const)('exports the matching local track and reports %s', async result => {
  nativeExport.mockResolvedValueOnce(result);
  await expect(duvetExport.exportDuvet([duvet])).resolves.toBe(result);
  expect(pickDirectory).toHaveBeenCalledWith({ requestLongTermAccess: false });
  expect(nativeExport).toHaveBeenCalledWith('content://documents/tree/chosen', duvet.url, expect.any(String));
});

test('backs up and restores the removed track, lyrics, and playlist memberships', async () => {
  useLyricsStore.getState().setLyrics('duvet', 'User-entered lyrics');
  usePlaylistStore.setState({
    playlists: [
      { id: 'p1', name: 'Favorites', itemIds: ['duvet', 'other'] },
      { id: 'p2', name: 'Old playlist', itemIds: ['duvet'] },
    ],
  });
  nativeExport.mockResolvedValueOnce('exists');
  await duvetExport.exportDuvet([duvet]);
  const metadata: unknown = JSON.parse(nativeExport.mock.calls[0][2]);
  expect(metadata).toMatchObject({
    version: 1,
    track: { id: 'duvet', title: 'Duvet', artist: 'Bôa' },
    lyrics: 'User-entered lyrics',
    playlists: [{ id: 'p1', name: 'Favorites' }, { id: 'p2', name: 'Old playlist' }],
  });
  useUserLibraryStore.getState().removeItem('duvet');
  usePlaylistStore.getState().removeItemEverywhere('duvet');
  usePlaylistStore.setState({ playlists: [{ id: 'p1', name: 'Renamed', itemIds: ['other'] }] });
  nativeRead.mockResolvedValueOnce({
    json: JSON.stringify({ ...JSON.parse(nativeExport.mock.calls[0][2]), audioFile: 'Duvet - Boa.mp3', sha256: 'a'.repeat(64) }),
    audioUri: 'content://documents/audio',
  });
  await expect(duvetExport.importDuvet()).resolves.toBe('imported');
  expect(nativeVerify).toHaveBeenCalledWith('file:///private/restored.mp3', 'a'.repeat(64));
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({
    ...duvet, url: 'file:///private/restored.mp3', fingerprint: 'a'.repeat(64), missing: false,
  });
  expect(useLyricsStore.getState().lyrics.duvet).toBe('User-entered lyrics');
  expect(usePlaylistStore.getState().playlists).toEqual([
    { id: 'p1', name: 'Renamed', itemIds: ['other', 'duvet'] },
    { id: 'p2', name: 'Old playlist', itemIds: ['duvet'] },
  ]);
});

test('import merges an existing track without erasing its artwork or other playlist tracks', async () => {
  useUserLibraryStore.setState({ items: [{ ...duvet, title: 'Old title', artwork: 'file:///cover.jpg' }] });
  useLyricsStore.getState().setLyrics('duvet', 'Current lyrics');
  usePlaylistStore.setState({ playlists: [{ id: 'p1', name: 'Favorites', itemIds: ['other', 'duvet'] }] });
  nativeRead.mockResolvedValueOnce({
    json: JSON.stringify({
      version: 1,
      audioFile: 'Duvet - Boa.mp3',
      sha256: 'a'.repeat(64),
      track: { id: 'duvet', title: 'Duvet', artist: 'Bôa', duration: 0, category: 'music' },
      lyrics: null,
      playlists: [{ id: 'p1', name: 'Favorites' }],
    }),
    audioUri: 'content://documents/audio',
  });
  await duvetExport.importDuvet();
  expect(useUserLibraryStore.getState().items[0]).toMatchObject({
    ...duvet, url: 'file:///private/restored.mp3', artwork: 'file:///cover.jpg',
    fingerprint: 'a'.repeat(64), missing: false,
  });
  expect(useLyricsStore.getState().lyrics.duvet).toBe('Current lyrics');
  expect(usePlaylistStore.getState().playlists[0].itemIds).toEqual(['other', 'duvet']);
});

test('Duvet backup accepts a new category', async () => {
  nativeRead.mockResolvedValueOnce({
    json: JSON.stringify({
      version: 1, audioFile: 'Duvet - Boa.mp3', sha256: 'a'.repeat(64),
      track: { id: 'duvet', title: 'Duvet', artist: 'Bôa', duration: 0, category: 'notification' },
      lyrics: null, playlists: [],
    }),
    audioUri: 'content://documents/audio',
  });
  await duvetExport.importDuvet();
  expect(useUserLibraryStore.getState().items[0].category).toBe('notification');
});

test('invalid backups and failed audio copies do not modify the library', async () => {
  nativeRead.mockResolvedValueOnce({ json: '{"version":2}', audioUri: 'content://documents/audio' });
  await expect(duvetExport.importDuvet()).rejects.toThrow('invalid or unsupported');
  expect(keepLocalCopy).not.toHaveBeenCalled();
  nativeRead.mockResolvedValueOnce({
    json: JSON.stringify({
      version: 1, audioFile: 'Duvet - Boa.mp3', sha256: 'a'.repeat(64),
      track: { id: 'duvet', title: 'Duvet', artist: 'Bôa', duration: 0, category: 'music' },
      lyrics: 'Backup lyrics', playlists: [],
    }),
    audioUri: 'content://documents/audio',
  });
  jest.mocked(keepLocalCopy).mockResolvedValueOnce([{
    status: 'error', sourceUri: 'content://documents/audio', copyError: 'Copy failed',
  }]);
  await expect(duvetExport.importDuvet()).rejects.toThrow('Copy failed');
  expect(useUserLibraryStore.getState().items).toEqual([duvet]);
  expect(useLyricsStore.getState().lyrics).toEqual({});
});

test('a checksum failure after copying leaves the library unchanged', async () => {
  nativeRead.mockResolvedValueOnce({
    json: JSON.stringify({
      version: 1, audioFile: 'Duvet - Boa.mp3', sha256: 'a'.repeat(64),
      track: { id: 'duvet', title: 'Duvet', artist: 'Bôa', duration: 0, category: 'music' },
      lyrics: 'Backup lyrics', playlists: [],
    }),
    audioUri: 'content://documents/audio',
  });
  nativeVerify.mockRejectedValueOnce(new Error('The restored audio does not match the backup.'));
  await expect(duvetExport.importDuvet()).rejects.toThrow('does not match');
  expect(useUserLibraryStore.getState().items).toEqual([duvet]);
  expect(useLyricsStore.getState().lyrics).toEqual({});
});

test('accepts an imported filename without an artist and rejects missing or ambiguous matches', async () => {
  nativeExport.mockResolvedValueOnce('exported');
  await expect(duvetExport.exportDuvet([{ ...duvet, title: 'boa - Duvet', artist: '' }])).resolves.toBe('exported');
  await expect(duvetExport.exportDuvet([{ ...duvet, artist: 'Different artist' }])).rejects.toThrow('not found');
  await expect(duvetExport.exportDuvet([duvet, { ...duvet, id: 'other' }])).rejects.toThrow('More than one');
  expect(pickDirectory).toHaveBeenCalledTimes(1);
});

test('cancelling the folder picker does not start an export', async () => {
  jest.mocked(pickDirectory).mockRejectedValueOnce({ code: 'CANCELLED' });
  jest.mocked(isErrorWithCode).mockReturnValueOnce(true);
  await expect(duvetExport.exportDuvet([duvet])).resolves.toBe('cancelled');
  expect(nativeExport).not.toHaveBeenCalled();
});

test('the Home menu starts export and reports failures', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const exportSpy = jest.spyOn(duvetExport, 'exportDuvet').mockRejectedValueOnce(new Error('Storage unavailable'));
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<HomeOptions />);
  });
  await ReactTestRenderer.act(() => {
    renderer!.root.findByProps({ accessibilityLabel: 'Home options' }).props.onPress();
  });
  expect(renderer!.root.findByType(Modal).props.visible).toBe(true);
  const exportText = renderer!.root.findAllByType(Text).find(node => node.props.children === 'Export Duvet');
  let action = exportText?.parent;
  while (action && typeof action.props.onPress !== 'function') {
    action = action.parent;
  }
  await ReactTestRenderer.act(async () => action!.props.onPress());
  expect(exportSpy).toHaveBeenCalledWith([duvet]);
  expect(alert).toHaveBeenLastCalledWith('Export failed', 'Storage unavailable');
  await ReactTestRenderer.act(() => renderer!.unmount());
  exportSpy.mockRestore();
  alert.mockRestore();
});

test('Home options opens metadata actions in the bottom sheet', async () => {
  const backup = jest.spyOn(libraryBackup, 'importLibraryBackup').mockResolvedValue('cancelled');
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<HomeOptions />); });
  await ReactTestRenderer.act(() => renderer!.root.findByProps({ accessibilityLabel: 'Home options' }).props.onPress());
  const pressText = async (label: string) => {
    let node = renderer!.root.findAllByType(Text).find(element => element.props.children === label)?.parent;
    while (node && typeof node.props.onPress !== 'function') {
      node = node.parent;
    }
    expect(node).toBeDefined();
    await ReactTestRenderer.act(async () => node!.props.onPress());
  };
  await pressText('Library backup');
  expect(renderer!.root.findByType(Modal).props.visible).toBe(true);
  await pressText('Import metadata');
  expect(backup).toHaveBeenCalledTimes(1);
  expect(renderer!.root.findByType(Modal).props.visible).toBe(false);
  await ReactTestRenderer.act(() => renderer!.unmount());
  backup.mockRestore();
});

test('Home refresh shows progress and reports unreadable files', async () => {
  let finish!: (result: { failed: number; ambiguous: number }) => void;
  const refresh = jest.spyOn(mediaLibrary, 'refreshMediaLibrary').mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<HomeOptions />); });
  await ReactTestRenderer.act(() => renderer!.root.findByProps({ accessibilityLabel: 'Home options' }).props.onPress());
  const text = renderer!.root.findAllByType(Text).find(node => node.props.children === 'Refresh phone audio');
  let button = text?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  await ReactTestRenderer.act(() => { button!.props.onPress(); });
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(renderer!.root.findAllByType(Text).map(node => node.props.children)).toContain('Scanning audio (this may take a while)…');
  expect(button!.props.disabled).toBe(true);
  await ReactTestRenderer.act(async () => { finish({ failed: 1, ambiguous: 2 }); });
  expect(alert).toHaveBeenCalledWith('Refresh needs attention', expect.stringContaining('1 file(s)'));
  expect(renderer!.root.findByType(Modal).props.visible).toBe(false);
  await ReactTestRenderer.act(() => renderer!.unmount());
  refresh.mockRestore();
  alert.mockRestore();
});

test('Home refresh reports permission failures', async () => {
  const refresh = jest.spyOn(mediaLibrary, 'refreshMediaLibrary').mockRejectedValue(new Error('Audio permission is required.'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<HomeOptions />); });
  await ReactTestRenderer.act(() => renderer!.root.findByProps({ accessibilityLabel: 'Home options' }).props.onPress());
  const text = renderer!.root.findAllByType(Text).find(node => node.props.children === 'Refresh phone audio');
  let button = text?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  await ReactTestRenderer.act(async () => button!.props.onPress());
  expect(alert).toHaveBeenCalledWith('Refresh failed', 'Audio permission is required.');
  await ReactTestRenderer.act(() => renderer!.unmount());
  refresh.mockRestore();
  alert.mockRestore();
});
