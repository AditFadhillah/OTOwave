import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Alert, FlatList, Image, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import TrackPlayer, { Event, useActiveTrack } from 'react-native-track-player';
import { QueuePanel } from '../src/components/QueuePanel';
import { TrackRow } from '../src/components/TrackRow';
import { usePersistPosition } from '../src/hooks/usePersistPosition';
import { usePlayAndOpen } from '../src/hooks/usePlayAndOpen';
import { PlaylistDetailScreen } from '../src/screens/PlaylistDetailScreen';
import { PlaylistsScreen } from '../src/screens/PlaylistsScreen';
import { FullPlayerScreen } from '../src/screens/FullPlayerScreen';
import { HomeScreen } from '../src/screens/HomeScreen';
import { EditItemScreen } from '../src/screens/EditItemScreen';
import { LibraryScreen } from '../src/screens/LibraryScreen';
import { getAudioDuration } from '../src/services/audioMetadata';
import * as mediaLibrary from '../src/services/mediaLibrary';
import * as playerController from '../src/services/playerController';
import {
  addToQueue,
  playItem,
  playNextFromQueue,
  playPlaylist,
  playPlaylistItem,
  togglePlayPause,
  toggleShuffle,
} from '../src/services/playerController';
import PlaybackService from '../src/services/PlaybackService';
import { useLibraryStore } from '../src/store/useLibraryStore';
import { useLyricsStore } from '../src/store/useLyricsStore';
import { usePlayerStore } from '../src/store/usePlayerStore';
import { usePlaylistStore } from '../src/store/usePlaylistStore';
import { useQueueStore } from '../src/store/useQueueStore';
import { useRecentStore } from '../src/store/useRecentStore';
import { useUserLibraryStore } from '../src/store/useUserLibraryStore';
import { mmkvStateStorage } from '../src/storage/mmkv';
import type { AudioItem } from '../src/types/audio';
import { colors } from '../src/theme';

jest.mock('../src/storage/mmkv', () => ({
  mmkvStateStorage: {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));

const mockNavigation = { navigate: jest.fn(), setOptions: jest.fn(), goBack: jest.fn() };
const mockRoute = { params: { id: 'p' } };
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useRoute: () => mockRoute,
}));

jest.mock('../src/services/audioMetadata', () => ({
  getAudioDuration: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('react-native-track-player', () => ({
  __esModule: true,
  default: {
    reset: jest.fn(),
    add: jest.fn(),
    setRate: jest.fn(),
    skip: jest.fn(),
    play: jest.fn(),
    getPlaybackState: jest.fn(() => ({ state: 'paused' })),
    getActiveTrackIndex: jest.fn(() => undefined),
    getTrack: jest.fn(() => ({ id: 'a' })),
    getActiveTrack: jest.fn(() => ({ id: 'a' })),
    getProgress: jest.fn(() => ({ position: 42, duration: 200 })),
    addEventListener: jest.fn(),
  },
  State: { Playing: 'playing', Buffering: 'buffering', Paused: 'paused', Stopped: 'stopped' },
  Event: {
    RemotePlay: 'play',
    RemotePause: 'pause',
    RemoteStop: 'stop',
    RemoteSeek: 'seek',
    RemoteJumpForward: 'forward',
    RemoteJumpBackward: 'backward',
    PlaybackQueueEnded: 'ended',
  },
  useActiveTrack: jest.fn(() => ({ id: 'a', title: 'Song a', artist: 'Artist' })),
  usePlaybackState: jest.fn(() => ({ state: 'paused' })),
  useProgress: jest.fn(() => ({ position: 0, duration: 200 })),
}));

const tracks: AudioItem[] = ['a', 'b', 'c', 'd'].map(id => ({
  id,
  url: `file://${id}`,
  title: `Song ${id}`,
  artist: 'Artist',
  duration: 0,
  category: 'music',
}));

function pressScreenText(root: ReactTestRenderer.ReactTestInstance, text: string) {
  let node = root.findAllByType(Text).find(element => element.props.children === text)?.parent;
  while (node && typeof node.props.onPress !== 'function') {
    node = node.parent;
  }
  expect(node).toBeDefined();
  node!.props.onPress();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute.params.id = 'p';
  jest.mocked(getAudioDuration).mockResolvedValue(200);
  useQueueStore.setState({ items: [], cycle: [], playlist: null, expanded: false });
  useRecentStore.setState({ entries: [] });
  useLibraryStore.setState({ positions: {} });
  useLyricsStore.setState({ lyrics: {} });
  usePlayerStore.setState({ repeat: 'off', shuffle: false, sleepEndsAt: null });
  useUserLibraryStore.setState({ items: tracks });
  usePlaylistStore.setState({
    playlists: [{ id: 'p', name: 'Road trip', itemIds: ['a', 'b', 'c'] }],
  });
});

test('library filters by saved category rather than the detected type', async () => {
  const media = { uri: 'content://media/1', fingerprint: 'hash', volume: 'external', modified: 1 };
  useUserLibraryStore.setState({
    items: [
      { ...tracks[0], category: 'podcast', media: { ...media, label: 'music' } },
      { ...tracks[1], media: { ...media, label: 'ringtone' } },
    ],
  });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['a', 'b']);
  const music = root.findAllByType(Text).find(node => node.props.children === 'Music');
  let button = music?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  expect(button).toBeDefined();
  await ReactTestRenderer.act(() => button!.props.onPress());
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['b']);
  const texts = root.findAllByType(Text).map(node => node.props.children);
  expect(texts).not.toContain('Ringtones');
  expect(texts).not.toContain('Add audio file from device');
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('library sort menu reorders the visible filtered list', async () => {
  useUserLibraryStore.setState({ items: [
    { ...tracks[0], title: 'Zulu', category: 'music' },
    { ...tracks[1], title: 'Alpha', category: 'music' },
    { ...tracks[2], title: 'Other', category: 'podcast' },
  ] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  const header = mockNavigation.setOptions.mock.calls[0][0].headerRight();
  await ReactTestRenderer.act(() => header.props.onPress());
  await ReactTestRenderer.act(() => pressScreenText(root, 'Title A–Z'));
  expect(root.findByType(FlatList).props.data.map((track: AudioItem) => track.title)).toEqual(['Alpha', 'Other', 'Zulu']);
  await ReactTestRenderer.act(() => pressScreenText(root, 'Music'));
  expect(root.findByType(FlatList).props.data.map((track: AudioItem) => track.title)).toEqual(['Alpha', 'Zulu']);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('library search combines title, artist and album matching with category and sort filters', async () => {
  useUserLibraryStore.setState({ items: [
    { ...tracks[0], title: 'Echo', artist: 'First', category: 'music' },
    { ...tracks[1], title: 'Another', artist: 'ECHO artist', category: 'music' },
    { ...tracks[2], title: 'Album match', album: 'Echoes', category: 'podcast' },
    { ...tracks[3], title: 'Hidden', artist: 'Echo', missing: true },
  ] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  const pressLabel = (label: string) => {
    const node = root.findAll(element => element.props.accessibilityLabel === label && typeof element.props.onPress === 'function')[0];
    expect(node).toBeDefined();
    node.props.onPress();
  };
  await ReactTestRenderer.act(() => pressLabel('Open library search'));
  await ReactTestRenderer.act(() => root.findByProps({ accessibilityLabel: 'Search library' }).props.onChangeText(' EcHo '));
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['a', 'b', 'c']);
  const header = mockNavigation.setOptions.mock.calls[0][0].headerRight();
  await ReactTestRenderer.act(() => header.props.onPress());
  await ReactTestRenderer.act(() => pressScreenText(root, 'Title A–Z'));
  await ReactTestRenderer.act(() => pressScreenText(root, 'Music'));
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['b', 'a']);
  await ReactTestRenderer.act(() => root.findByProps({ accessibilityLabel: 'Search library' }).props.onChangeText('not found'));
  expect(root.findByType(FlatList).props.data).toHaveLength(0);
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('No audio matches your search.');
  await ReactTestRenderer.act(() => pressLabel('Close library search'));
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['b', 'a']);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('sleep button opens timer choices and can set or cancel the timer', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<FullPlayerScreen />); });
  const root = renderer!.root;
  const pressButton = (label: string) => {
    const button = root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0];
    expect(button).toBeDefined();
    button.props.onPress();
  };
  await ReactTestRenderer.act(() => pressButton('Sleep timer'));
  expect(root.findAllByType(Modal).some(modal => modal.props.visible)).toBe(true);
  await ReactTestRenderer.act(() => pressScreenText(root, '30 min'));
  expect(usePlayerStore.getState().sleepEndsAt).toBe(1_000_000 + 30 * 60_000);
  await ReactTestRenderer.act(() => pressButton('Sleep timer active'));
  await ReactTestRenderer.act(() => pressScreenText(root, 'Off'));
  expect(usePlayerStore.getState().sleepEndsAt).toBeNull();
  await ReactTestRenderer.act(() => renderer!.unmount());
  now.mockRestore();
});

test('bulk category selection survives filter changes and preserves track data', async () => {
  const first: AudioItem = { ...tracks[0], category: 'music', startAt: 12 };
  const second: AudioItem = { ...tracks[1], category: 'recording' };
  const third: AudioItem = { ...tracks[2], category: 'recording' };
  useUserLibraryStore.setState({ items: [first, second, third] });
  useLyricsStore.setState({ lyrics: { a: 'Saved lyrics' } });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  const pressText = (text: string) => {
    let node = root.findAllByType(Text).find(element => element.props.children === text)?.parent;
    while (node && typeof node.props.onPress !== 'function') {
      node = node.parent;
    }
    expect(node).toBeDefined();
    node!.props.onPress();
  };
  const row = root.findAllByType(TrackRow)[0];
  const longPress = row.findAll(node => node !== row && typeof node.props.onLongPress === 'function')[0];
  expect(longPress).toBeDefined();
  await ReactTestRenderer.act(() => longPress!.props.onLongPress());
  expect(root.findAllByType(TrackRow)[0].props.selected).toBe(true);
  await ReactTestRenderer.act(() => pressText('Recordings'));
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('1 selected');
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onPress());
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('2 selected');
  await ReactTestRenderer.act(() => pressText('Category'));
  const notification = root.findAll(node =>
    node.props.accessibilityLabel === 'Set category to Notification' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => notification.props.onPress());
  expect(useUserLibraryStore.getState().items).toEqual([
    { ...first, category: 'notification', updatedAt: expect.any(Number) },
    { ...second, category: 'notification', updatedAt: expect.any(Number) },
    third,
  ]);
  expect(useLyricsStore.getState().lyrics.a).toBe('Saved lyrics');
  expect(usePlaylistStore.getState().playlists[0].itemIds).toEqual(['a', 'b', 'c']);
  expect(root.findAllByType(Text).map(node => node.props.children)).not.toContain('2 selected');
  expect(root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['c']);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('select visible adds to the selection and cancel leaves categories unchanged', async () => {
  useUserLibraryStore.setState({
    items: [tracks[0], { ...tracks[1], category: 'recording' }, { ...tracks[2], category: 'recording' }],
  });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  const pressText = (text: string) => {
    let node = root.findAllByType(Text).find(element => element.props.children === text)?.parent;
    while (node && typeof node.props.onPress !== 'function') {
      node = node.parent;
    }
    expect(node).toBeDefined();
    node!.props.onPress();
  };
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onLongPress());
  await ReactTestRenderer.act(() => pressText('Recordings'));
  await ReactTestRenderer.act(() => pressText('Select visible'));
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('3 selected');
  await ReactTestRenderer.act(() => pressText('Cancel'));
  expect(useUserLibraryStore.getState().items.map(item => item.category)).toEqual(['music', 'recording', 'recording']);
  expect(root.findAllByType(TrackRow).every(row => !row.props.selectionMode)).toBe(true);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('deselecting the last track exits selection mode without modifying it', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onLongPress());
  expect(root.findAllByType(TrackRow)[0].props.selectionMode).toBe(true);
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onPress());
  expect(root.findAllByType(TrackRow)[0].props.selectionMode).toBe(false);
  expect(useUserLibraryStore.getState().items).toEqual(tracks);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('selected tracks are added to one playlist without duplicates or removing other memberships', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  useUserLibraryStore.setState({
    items: [tracks[0], { ...tracks[1], category: 'recording' }, tracks[2]],
  });
  usePlaylistStore.setState({
    playlists: [
      { id: 'target', name: 'Favorites', itemIds: ['b', 'c'] },
      { id: 'other', name: 'Other', itemIds: ['a'] },
    ],
  });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  const pressText = (text: string) => {
    let node = root.findAllByType(Text).find(element => element.props.children === text)?.parent;
    while (node && typeof node.props.onPress !== 'function') {
      node = node.parent;
    }
    expect(node).toBeDefined();
    node!.props.onPress();
  };
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onLongPress());
  await ReactTestRenderer.act(() => pressText('Recordings'));
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onPress());
  await ReactTestRenderer.act(() => pressText('Add to playlist'));
  const target = root.findAll(node =>
    node.props.accessibilityLabel === 'Add selected tracks to Favorites' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => target.props.onPress());
  expect(usePlaylistStore.getState().playlists).toEqual([
    { id: 'target', name: 'Favorites', itemIds: ['b', 'c', 'a'] },
    { id: 'other', name: 'Other', itemIds: ['a'] },
  ]);
  expect(alert).toHaveBeenCalledWith('Added to playlist', expect.any(String));
  expect(root.findAllByType(TrackRow)[0].props.selectionMode).toBe(false);
  await ReactTestRenderer.act(() => renderer!.unmount());
  alert.mockRestore();
});

test('playlist selection can be dismissed when there are no playlists', async () => {
  usePlaylistStore.setState({ playlists: [] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  const root = renderer!.root;
  await ReactTestRenderer.act(() => root.findAllByType(TrackRow)[0].props.onLongPress());
  const text = root.findAllByType(Text).find(node => node.props.children === 'Add to playlist');
  let button = text?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  await ReactTestRenderer.act(() => button!.props.onPress());
  expect(root.findAllByType(Text).map(node => node.props.children))
    .toContain('No playlists yet. Create one in the Playlists tab.');
  const close = root.findAll(node =>
    node.props.accessibilityLabel === 'Close selection options' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => close.props.onPress());
  expect(root.findAllByType(TrackRow)[0].props.selected).toBe(true);
  expect(usePlaylistStore.getState().playlists).toEqual([]);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('track options combine editing, queue and playlist actions', async () => {
  const onEdit = jest.fn();
  const queue = jest.spyOn(playerController, 'addToQueueOrPlay').mockResolvedValue();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<TrackRow item={tracks[0]} onPress={() => {}} onEdit={onEdit} />);
  });
  const root = renderer!.root;
  const options = root.findAll(node =>
    node.props.accessibilityLabel === 'Options for Song a' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => options.props.onPress());
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('Add to queue');
  const add = root.findAllByType(Text).find(node => node.props.children === 'Add to queue');
  let addButton = add?.parent;
  while (addButton && typeof addButton.props.onPress !== 'function') {
    addButton = addButton.parent;
  }
  await ReactTestRenderer.act(() => addButton!.props.onPress());
  expect(queue).toHaveBeenCalledWith(tracks[0]);
  await ReactTestRenderer.act(() => options.props.onPress());
  const playlist = root.findAllByType(Text).find(node => node.props.children === 'Road trip');
  let playlistButton = playlist?.parent;
  while (playlistButton && typeof playlistButton.props.onPress !== 'function') {
    playlistButton = playlistButton.parent;
  }
  await ReactTestRenderer.act(() => playlistButton!.props.onPress());
  expect(usePlaylistStore.getState().playlists[0].itemIds).not.toContain('a');
  const edit = root.findAll(node =>
    node.props.accessibilityLabel === 'Edit track' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => edit.props.onPress());
  expect(onEdit).toHaveBeenCalledTimes(1);
  await ReactTestRenderer.act(() => renderer!.unmount());
  queue.mockRestore();
});

test('recent history records standalone tracks and playlists without consuming slots for playlist tracks', async () => {
  await playItem(tracks[3]);
  await playPlaylist('p', tracks.slice(0, 3), false);
  await playNextFromQueue();
  await playPlaylistItem('a');
  expect(useRecentStore.getState().entries).toEqual([
    { type: 'playlist', id: 'p' },
    { type: 'track', id: 'd' },
  ]);
  addToQueue(tracks[1]);
  await playNextFromQueue();
  expect(useRecentStore.getState().entries[0]).toEqual({ type: 'track', id: 'b' });
  await playNextFromQueue();
  expect(useRecentStore.getState().entries[0]).toEqual({ type: 'playlist', id: 'p' });
});

test('queued playback uses the latest library URI after a file is linked', async () => {
  addToQueue(tracks[0]);
  useUserLibraryStore.setState({ items: [{ ...tracks[0], url: 'content://media/1' }, ...tracks.slice(1)] });
  await playNextFromQueue();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a', url: 'content://media/1' }));
});

test('playlist playback skips missing tracks without removing their saved membership', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false);
  useUserLibraryStore.setState({ items: [tracks[0], { ...tracks[1], missing: true }, ...tracks.slice(2)] });
  await playNextFromQueue();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c' }));
  expect(usePlaylistStore.getState().playlists[0].itemIds).toContain('b');
});

test('recent history keeps six distinct entries, moves replays to the front, and removes deleted items', async () => {
  for (let i = 0; i < 7; i++) {
    useRecentStore.getState().record({ type: 'track', id: String(i) });
  }
  useRecentStore.getState().record({ type: 'track', id: '2' });
  expect(useRecentStore.getState().entries.map(entry => entry.id)).toEqual(['2', '6', '5', '4', '3', '1']);
  useRecentStore.getState().record({ type: 'playlist', id: 'p' });
  usePlaylistStore.getState().deletePlaylist('p');
  expect(useRecentStore.getState().entries.some(entry => entry.id === 'p')).toBe(false);
  useUserLibraryStore.getState().removeItem('2');
  expect(useRecentStore.getState().entries.some(entry => entry.id === '2')).toBe(false);
});

test('a failed playback does not appear in recents', async () => {
  jest.mocked(TrackPlayer.play).mockRejectedValueOnce(new Error('Cannot play'));
  await expect(playItem(tracks[0])).rejects.toThrow('Cannot play');
  expect(useRecentStore.getState().entries).toEqual([]);
});

test('recent history is persisted and rehydrated', async () => {
  await playItem(tracks[0]);
  const saved = JSON.stringify({ state: { entries: [{ type: 'track', id: 'a' }] }, version: 0 });
  expect(mmkvStateStorage.setItem).toHaveBeenLastCalledWith('recentPlayback', saved);
  useRecentStore.setState({ entries: [] });
  jest.mocked(mmkvStateStorage.getItem).mockReturnValueOnce(saved);
  await useRecentStore.persist.rehydrate();
  expect(useRecentStore.getState().entries).toEqual([{ type: 'track', id: 'a' }]);
});

test('lyrics are persisted per track and removed with their library item', async () => {
  useLyricsStore.getState().setLyrics('a', 'First line\nSecond line');
  useLyricsStore.getState().setLyrics('b', 'Other lyrics');
  const saved = JSON.stringify({
    state: { lyrics: { a: 'First line\nSecond line', b: 'Other lyrics' } },
    version: 0,
  });
  expect(mmkvStateStorage.setItem).toHaveBeenLastCalledWith('lyrics', saved);
  useLyricsStore.setState({ lyrics: {} });
  jest.mocked(mmkvStateStorage.getItem).mockReturnValueOnce(saved);
  await useLyricsStore.persist.rehydrate();
  expect(useLyricsStore.getState().lyrics).toEqual({ a: 'First line\nSecond line', b: 'Other lyrics' });
  useUserLibraryStore.getState().removeItem('a');
  expect(useLyricsStore.getState().lyrics).toEqual({ b: 'Other lyrics' });
  useLyricsStore.getState().setLyrics('b', '  ');
  expect(useLyricsStore.getState().lyrics).toEqual({});
});

test('lyrics view keeps controls and saves drafts to the original track when playback changes', async () => {
  const previous = jest.spyOn(playerController, 'skipToPreviousItem').mockResolvedValue();
  const playPause = jest.spyOn(playerController, 'togglePlayPause').mockResolvedValue();
  const next = jest.spyOn(playerController, 'skipToNextItem').mockResolvedValue(true);
  const activeTrack = jest.mocked(useActiveTrack);
  activeTrack.mockReturnValue({ id: 'a', url: 'file://a', title: 'Song a', artist: 'Artist' });
  useLyricsStore.getState().setLyrics('b', 'Lyrics for b');
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<FullPlayerScreen />);
  });
  const root = renderer!.root;
  function pressLabel(label: string) {
    const button = root.findAll(node =>
      node.props.accessibilityLabel === label && typeof node.props.onPress === 'function',
    )[0];
    expect(button).toBeDefined();
    button.props.onPress();
  }
  function pressText(text: string) {
    const node = root.findAllByType(Text).find(element => element.props.children === text);
    let parent = node?.parent;
    while (parent && typeof parent.props.onPress !== 'function') {
      parent = parent.parent;
    }
    expect(parent).not.toBeNull();
    parent!.props.onPress();
  }
  await ReactTestRenderer.act(() => pressLabel('Open lyrics'));
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('No lyrics yet. Use the options menu to add them.');
  await ReactTestRenderer.act(() => pressLabel('Previous'));
  await ReactTestRenderer.act(() => pressLabel('Play'));
  await ReactTestRenderer.act(() => pressLabel('Next'));
  expect(previous).toHaveBeenCalledTimes(1);
  expect(playPause).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledTimes(1);
  await ReactTestRenderer.act(() => pressLabel('Lyrics options'));
  await ReactTestRenderer.act(() => pressText('Edit lyrics'));
  await ReactTestRenderer.act(() => root.findByProps({ accessibilityLabel: 'Lyrics text' }).props.onChangeText('Lyrics for a'));

  activeTrack.mockReturnValue(undefined);
  await ReactTestRenderer.act(() => renderer!.update(<FullPlayerScreen />));
  expect(root.findByProps({ accessibilityLabel: 'Lyrics text' }).props.value).toBe('Lyrics for a');
  activeTrack.mockReturnValue({ id: 'b', url: 'file://b', title: 'Song b', artist: 'Artist' });
  await ReactTestRenderer.act(() => renderer!.update(<FullPlayerScreen />));
  await ReactTestRenderer.act(() => pressText('Save'));
  expect(useLyricsStore.getState().lyrics).toEqual({ a: 'Lyrics for a', b: 'Lyrics for b' });
  expect(root.findAllByType(Text).map(node => node.props.children)).toContain('Lyrics for b');
  await ReactTestRenderer.act(() => pressLabel('Close lyrics'));
  expect(root.findAll(node => node.props.accessibilityLabel === 'Open lyrics').length).toBeGreaterThan(0);
  await ReactTestRenderer.act(() => renderer!.unmount());
  activeTrack.mockReturnValue({ id: 'a', url: 'file://a', title: 'Song a', artist: 'Artist' });
  previous.mockRestore();
  playPause.mockRestore();
  next.mockRestore();
});

test('home recent cards open playlists with a back route or play a track', async () => {
  await playItem(tracks[3]);
  await playPlaylist('p', tracks.slice(0, 3), false);
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<HomeScreen />);
  });
  const root = renderer!.root;
  const headings = root.findAllByType(Text).map(node => node.props.children);
  expect(headings.indexOf('Recently played')).toBeLessThan(headings.indexOf('Continue listening'));
  const playlist = root.findAll(node =>
    node.props.accessibilityLabel === 'Open playlist Road trip' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => playlist.props.onPress());
  expect(mockNavigation.navigate).toHaveBeenLastCalledWith('Playlists', {
    screen: 'PlaylistDetail',
    params: { id: 'p' },
    initial: false,
  });
  const track = root.findAll(node =>
    node.props.accessibilityLabel === 'Play Song d' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(async () => track.props.onPress());
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'd' }));
  expect(mockNavigation.navigate).toHaveBeenLastCalledWith('FullPlayer');
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('recent cards wrap into three columns within the available width', async () => {
  const items = Array.from({ length: 6 }, (_, index) => ({
    ...tracks[0],
    id: `recent-${index}`,
    title: `Recent ${index}`,
  }));
  useUserLibraryStore.setState({ items });
  items.forEach(item => useRecentStore.getState().record({ type: 'track', id: item.id }));
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<HomeScreen />);
  });
  const views = renderer!.root.findAllByType(View);
  const grid = views.find(view => view.props.testID === 'recent-grid');
  const columns = views.filter(view => view.props.testID === 'recent-column');
  expect(grid).toBeDefined();
  expect(columns).toHaveLength(6);
  expect(StyleSheet.flatten(grid!.props.style)).toMatchObject({
    flexDirection: 'row',
    flexWrap: 'wrap',
  });
  const width = Number.parseFloat(String(StyleSheet.flatten(columns[0].props.style).width));
  expect(width * 3).toBeLessThanOrEqual(100);
  expect(width * 4).toBeGreaterThan(100);
  expect(columns.every(column => StyleSheet.flatten(column.props.style).width === `${width}%`)).toBe(true);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('recent track and playlist cards show artwork in playlist order with fallbacks', async () => {
  const media = { uri: 'content://media/1', fingerprint: 'hash', volume: 'external', modified: 1, label: 'music' as const };
  const items = [
    { ...tracks[0], artwork: 'file://cover-a' },
    { ...tracks[1], media },
    { ...tracks[2] },
    { ...tracks[3], artwork: 'file://cover-d' },
    { ...tracks[0], id: 'e', artwork: 'file://cover-e' },
  ];
  const artwork = jest.spyOn(mediaLibrary, 'getEmbeddedArtwork').mockResolvedValue('file://embedded-b');
  useUserLibraryStore.setState({ items });
  usePlaylistStore.setState({ playlists: [{ id: 'p', name: 'Road trip', itemIds: ['a', 'b', 'c', 'd', 'e'] }] });
  useRecentStore.setState({ entries: [{ type: 'playlist', id: 'p' }, { type: 'track', id: 'a' }] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { renderer = ReactTestRenderer.create(<HomeScreen />); });
  const root = renderer!.root;
  const playlist = root.findAll(node => node.props.accessibilityLabel === 'Open playlist Road trip' && typeof node.props.onPress === 'function')[0];
  const track = root.findAll(node => node.props.accessibilityLabel === 'Play Song a' && typeof node.props.onPress === 'function')[0];
  expect(playlist.findAllByType(View).filter(node => node.props.testID === 'recent-artwork-tile')).toHaveLength(4);
  expect(playlist.findAllByType(Image).map(image => image.props.source.uri)).toEqual([
    'file://cover-a', 'file://embedded-b', 'file://cover-d',
  ]);
  expect(track.findByType(Image).props.source.uri).toBe('file://cover-a');
  expect(playlist.findAllByType(Text).map(node => node.props.children)).toEqual(['Road trip']);
  await ReactTestRenderer.act(() => track.findByType(Image).props.onError());
  expect(track.findAllByType(Image)).toHaveLength(0);
  await ReactTestRenderer.act(() => renderer!.unmount());
  artwork.mockRestore();
});

test('short and empty playlists render without inventing cover images', async () => {
  useUserLibraryStore.setState({ items: [{ ...tracks[0], artwork: 'file://cover-a' }] });
  usePlaylistStore.setState({ playlists: [
    { id: 'short', name: 'Short', itemIds: ['a', 'missing'] },
    { id: 'empty', name: 'Empty', itemIds: [] },
  ] });
  useRecentStore.setState({ entries: [{ type: 'playlist', id: 'short' }, { type: 'playlist', id: 'empty' }] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<HomeScreen />); });
  const root = renderer!.root;
  const short = root.findAll(node => node.props.accessibilityLabel === 'Open playlist Short' && typeof node.props.onPress === 'function')[0];
  const empty = root.findAll(node => node.props.accessibilityLabel === 'Open playlist Empty' && typeof node.props.onPress === 'function')[0];
  expect(short.findAllByType(View).filter(node => node.props.testID === 'recent-artwork-tile')).toHaveLength(4);
  expect(short.findAllByType(Image).map(image => image.props.source.uri)).toEqual(['file://cover-a']);
  expect(empty.findAllByType(Image)).toHaveLength(0);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('playlist list displays the first four track covers and updates when tracks change', async () => {
  useUserLibraryStore.setState({ items: tracks.map((track, index) => ({ ...track, artwork: `file://cover-${index}` })) });
  usePlaylistStore.setState({ playlists: [{ id: 'p', name: 'Road trip', itemIds: ['a', 'b', 'c', 'd'] }] });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<PlaylistsScreen />); });
  const root = renderer!.root;
  const row = () => root.findAll(node => node.props.accessibilityLabel === 'Open playlist Road trip' && typeof node.props.onPress === 'function')[0];
  expect(row().findAllByType(Image).map(image => image.props.source.uri)).toEqual([
    'file://cover-0', 'file://cover-1', 'file://cover-2', 'file://cover-3',
  ]);
  await ReactTestRenderer.act(() => usePlaylistStore.getState().removeItem('p', 'b'));
  expect(row().findAllByType(Image).map(image => image.props.source.uri)).toEqual([
    'file://cover-0', 'file://cover-2', 'file://cover-3',
  ]);
  expect(row().findAllByType(View).filter(node => node.props.testID === 'recent-artwork-tile')).toHaveLength(4);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('playlist retains every song while advancing and can be replayed from any song', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false);
  expect(useQueueStore.getState().items).toEqual([]);
  expect(await playNextFromQueue()).toBe(true);
  expect(useQueueStore.getState().playlist?.currentId).toBe('b');
  expect(usePlaylistStore.getState().playlists[0].itemIds).toEqual(['a', 'b', 'c']);

  await playPlaylistItem('a');
  expect(useQueueStore.getState().playlist?.currentId).toBe('a');
  expect(await playNextFromQueue()).toBe(true);
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }));

  await playPlaylistItem('c');
  expect(await playNextFromQueue()).toBe(false);
  usePlayerStore.getState().setRepeat('playlist');
  expect(await playNextFromQueue()).toBe(true);
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }));
});

test('queued songs play before the next playlist song without consuming the playlist', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false, 'b');
  addToQueue(tracks[3]);
  expect(await playNextFromQueue()).toBe(true);
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'd' }));
  expect(await playNextFromQueue()).toBe(true);
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c' }));
  await playItem(tracks[3]);
  expect(useQueueStore.getState().playlist).toBeNull();
});

test('playlist edits are reflected during playback', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false);
  usePlaylistStore.getState().removeItem('p', 'b');
  usePlaylistStore.getState().addItem('p', 'd');
  await playNextFromQueue();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c' }));
  await playNextFromQueue();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'd' }));
});

test('shuffle preserves the current song and disabling it restores playlist order', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false, 'b');
  toggleShuffle();
  expect(useQueueStore.getState().playlist?.currentId).toBe('b');
  toggleShuffle();
  await playNextFromQueue();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c' }));
});

test('a restored playlist starts its current song when no native track is loaded', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false, 'b');
  await togglePlayPause();
  expect(TrackPlayer.add).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }));
});

test('music starts at zero while podcasts and audiobooks resume their saved positions', async () => {
  const podcast: AudioItem = { ...tracks[1], category: 'podcast' };
  const audiobook: AudioItem = { ...tracks[2], category: 'audiobook' };
  useUserLibraryStore.setState({ items: [tracks[0], podcast, audiobook] });
  useLibraryStore.setState({ positions: { a: 12, b: 42, c: 120 } });

  await playItem(tracks[0]);
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 0);
  await playPlaylist('p', [tracks[0], podcast, audiobook], false);
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 42);
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 120);
});

test('custom starts apply to music and preserve later podcast and audiobook positions', async () => {
  const music: AudioItem = { ...tracks[0], startAt: 30 };
  const podcast: AudioItem = { ...tracks[1], category: 'podcast', startAt: 30 };
  const audiobook: AudioItem = { ...tracks[2], category: 'audiobook', startAt: 30 };
  useUserLibraryStore.setState({ items: [music, podcast, audiobook] });
  useLibraryStore.setState({ positions: { a: 90, b: 10, c: 120 } });
  await playItem(music);
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 30);
  await playPlaylist('p', [music, podcast, audiobook], false);
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 30);
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 120);
});

test('queued tracks use the latest edited start time and can reset it to zero', async () => {
  addToQueue({ ...tracks[0], startAt: 80 });
  useUserLibraryStore.getState().updateItem('a', { startAt: 15 });
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 15);
  useUserLibraryStore.getState().updateItem('a', { startAt: 0 });
  await playItem({ ...tracks[0], startAt: 80 });
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 0);
});

test('edit audio saves a chosen start time without changing playback immediately', async () => {
  mockRoute.params.id = 'a';
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<EditItemScreen />);
  });
  expect(getAudioDuration).toHaveBeenCalledWith(tracks[0].url);
  const slider = renderer!.root.findByType(Slider);
  expect(slider.props.maximumValue).toBe(199);
  await ReactTestRenderer.act(() => slider.props.onValueChange(35));
  const save = renderer!.root.findAllByType(Text).find(node => node.props.children === 'Save');
  let button = save?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  await ReactTestRenderer.act(() => button!.props.onPress());
  expect(useUserLibraryStore.getState().items[0].startAt).toBe(35);
  expect(TrackPlayer.skip).not.toHaveBeenCalled();
  expect(mockNavigation.goBack).toHaveBeenCalled();
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('editing a category changes filtering and new types do not resume old positions', async () => {
  mockRoute.params.id = 'a';
  useLibraryStore.setState({ positions: { a: 42 } });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { renderer = ReactTestRenderer.create(<EditItemScreen />); });
  const pressText = (text: string) => {
    let node = renderer!.root.findAllByType(Text).find(element => element.props.children === text)?.parent;
    while (node && typeof node.props.onPress !== 'function') {
      node = node.parent;
    }
    expect(node).toBeDefined();
    node!.props.onPress();
  };
  await ReactTestRenderer.act(() => pressText('Notification'));
  await ReactTestRenderer.act(() => pressText('Save'));
  expect(useUserLibraryStore.getState().items[0].category).toBe('notification');
  await ReactTestRenderer.act(() => renderer!.unmount());
  await playItem(tracks[0]);
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 0);

  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<LibraryScreen />); });
  await ReactTestRenderer.act(() => pressText('Notifications'));
  expect(renderer!.root.findByType(FlatList).props.data.map((item: AudioItem) => item.id)).toEqual(['a']);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('duration errors are visible and do not erase a saved start time', async () => {
  mockRoute.params.id = 'a';
  useUserLibraryStore.setState({ items: [{ ...tracks[0], startAt: 25 }] });
  jest.mocked(getAudioDuration).mockRejectedValueOnce(new Error('Audio unavailable'));
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<EditItemScreen />);
  });
  expect(renderer!.root.findAllByType(Text).map(node => node.props.children)).toContain('Audio unavailable');
  expect(renderer!.root.findAllByType(Slider)).toHaveLength(0);
  const save = renderer!.root.findAllByType(Text).find(node => node.props.children === 'Save');
  let button = save?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  await ReactTestRenderer.act(() => button!.props.onPress());
  expect(useUserLibraryStore.getState().items[0].startAt).toBe(25);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('resuming a paused song does not reload or seek it', async () => {
  jest.mocked(TrackPlayer.getActiveTrackIndex).mockResolvedValueOnce(0);
  await togglePlayPause();
  expect(TrackPlayer.play).toHaveBeenCalled();
  expect(TrackPlayer.reset).not.toHaveBeenCalled();
  expect(TrackPlayer.skip).not.toHaveBeenCalled();
});

test('saved positions respect the current category even for a previously queued item', async () => {
  const previouslyPodcast: AudioItem = { ...tracks[0], category: 'podcast' };
  useLibraryStore.setState({ positions: { a: 42 } });
  addToQueue(previouslyPodcast);
  await playNextFromQueue();
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 0);
});

test('position saving ignores music but continues for podcasts', async () => {
  function Monitor() {
    usePersistPosition();
    return null;
  }
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Monitor />);
  });
  expect(useLibraryStore.getState().positions.a).toBeUndefined();
  await ReactTestRenderer.act(() => renderer!.unmount());

  useUserLibraryStore.setState({ items: [{ ...tracks[0], category: 'notification' }] });
  await ReactTestRenderer.act(async () => { renderer = ReactTestRenderer.create(<Monitor />); });
  expect(useLibraryStore.getState().positions.a).toBeUndefined();
  await ReactTestRenderer.act(() => renderer!.unmount());

  useUserLibraryStore.setState({
    items: [{ ...tracks[0], category: 'podcast' }],
  });
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Monitor />);
  });
  expect(useLibraryStore.getState().positions.a).toBe(42);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('music rows hide old saved positions while podcasts show them', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <TrackRow item={tracks[0]} resumeAt={42} onPress={() => {}} />,
    );
  });
  expect(renderer!.root.findAllByType(Text).map(node => node.props.children)).not.toContain('0:42');
  await ReactTestRenderer.act(() => {
    renderer!.update(
      <TrackRow item={{ ...tracks[0], category: 'podcast' }} resumeAt={42} onPress={() => {}} />,
    );
  });
  expect(renderer!.root.findAllByType(Text).map(node => node.props.children)).toContain('0:42');
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('finishing a song clears its saved position before repeating the playlist', async () => {
  usePlaylistStore.setState({
    playlists: [{ id: 'p', name: 'Solo', itemIds: ['a'] }],
  });
  usePlayerStore.getState().setRepeat('playlist');
  await playPlaylist('p', tracks.slice(0, 1), false);
  useLibraryStore.getState().setPosition('a', 90);
  await PlaybackService();
  const listener = jest.mocked(TrackPlayer.addEventListener).mock.calls
    .find(([event]) => event === Event.PlaybackQueueEnded)?.[1];
  expect(listener).toBeDefined();
  const onEnded = listener as (event: { track: number; position: number }) => Promise<void>;
  await onEnded({ track: 0, position: 100 });
  expect(useLibraryStore.getState().positions.a).toBe(0);
  expect(TrackPlayer.skip).toHaveBeenLastCalledWith(0, 0);
});

test('collapsible playlist panel shows its name and all songs after advancing', async () => {
  await playPlaylist('p', tracks.slice(0, 3), false);
  await playNextFromQueue();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<QueuePanel />);
  });
  const root = renderer!.root;
  const header = root.findAll(node =>
    node.props.accessibilityState?.expanded === false && typeof node.props.onPress === 'function',
  )[0];
  expect(root.findAllByType(Text).map(node => node.props.children).flat()).toContain('Road trip');
  await ReactTestRenderer.act(() => header.props.onPress());
  const text = root.findAllByType(Text).map(node => node.props.children);
  expect(text).toEqual(expect.arrayContaining(['Song a', 'Song b', 'Song c']));
  expect(text).not.toContain('Clear queue');
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('playlist options rename and delete with confirmation', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<PlaylistDetailScreen />);
  });
  const root = renderer!.root;
  const button = root.findAll(node =>
    node.props.accessibilityLabel === 'Playlist options' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => button.props.onPress());
  function pressText(text: string) {
    const node = root.findAllByType(Text).find(element => element.props.children === text);
    let parent = node?.parent;
    while (parent && typeof parent.props.onPress !== 'function') {
      parent = parent.parent;
    }
    expect(parent).not.toBeNull();
    parent!.props.onPress();
  }
  await ReactTestRenderer.act(() => pressText('Rename playlist'));
  await ReactTestRenderer.act(() => root.findByType(TextInput).props.onChangeText('  New name  '));
  await ReactTestRenderer.act(() => pressText('Save'));
  expect(usePlaylistStore.getState().playlists[0].name).toBe('New name');
  expect(mockNavigation.setOptions).toHaveBeenLastCalledWith({ title: 'New name' });

  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await ReactTestRenderer.act(() => button.props.onPress());
  await ReactTestRenderer.act(() => pressText('Delete playlist'));
  expect(usePlaylistStore.getState().playlists).toHaveLength(1);
  expect(alert).toHaveBeenCalledWith(
    'Delete playlist?', expect.any(String), expect.arrayContaining([expect.objectContaining({ text: 'Delete' })]),
  );
  const buttons = alert.mock.calls[0][2];
  await ReactTestRenderer.act(() => buttons?.find(b => b.text === 'Delete')?.onPress?.());
  expect(usePlaylistStore.getState().playlists).toHaveLength(0);
  expect(mockNavigation.goBack).toHaveBeenCalled();
  alert.mockRestore();
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('playlist list menus rename or delete only the selected playlist', async () => {
  usePlaylistStore.setState({ playlists: [
    { id: 'p', name: 'Road trip', itemIds: ['a'] },
    { id: 'q', name: 'Favorites', itemIds: ['b'] },
  ] });
  useRecentStore.setState({ entries: [{ type: 'playlist', id: 'q' }] });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<PlaylistsScreen />); });
  const root = renderer!.root;
  const pressLabel = (label: string) => {
    const button = root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0];
    expect(button).toBeDefined();
    button.props.onPress();
  };
  await ReactTestRenderer.act(() => pressLabel('Options for playlist Favorites'));
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
  await ReactTestRenderer.act(() => pressScreenText(root, 'Rename playlist'));
  await ReactTestRenderer.act(() => root.findByProps({ accessibilityLabel: 'Playlist name' }).props.onChangeText('  New favorites  '));
  await ReactTestRenderer.act(() => pressScreenText(root, 'Save'));
  expect(usePlaylistStore.getState().playlists.map(playlist => playlist.name)).toEqual(['Road trip', 'New favorites']);
  await ReactTestRenderer.act(() => pressLabel('Open playlist Road trip'));
  expect(mockNavigation.navigate).toHaveBeenLastCalledWith('PlaylistDetail', { id: 'p' });

  await ReactTestRenderer.act(() => pressLabel('Options for playlist New favorites'));
  await ReactTestRenderer.act(() => pressScreenText(root, 'Delete playlist'));
  expect(usePlaylistStore.getState().playlists).toHaveLength(2);
  const buttons = alert.mock.calls[0][2];
  await ReactTestRenderer.act(() => buttons?.find(button => button.text === 'Delete')?.onPress?.());
  expect(usePlaylistStore.getState().playlists.map(playlist => playlist.id)).toEqual(['p']);
  expect(useUserLibraryStore.getState().items.map(item => item.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(useRecentStore.getState().entries).toEqual([]);
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
  await ReactTestRenderer.act(() => renderer!.unmount());
  alert.mockRestore();
});

test('shuffle and repeat labels reflect active state with color and accessibility', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => { renderer = ReactTestRenderer.create(<FullPlayerScreen />); });
  const root = renderer!.root;
  for (const label of ['Shuffle', 'Repeat']) {
    const button = () => root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0];
    const text = () => root.findAllByType(Text).find(node => node.props.children === label)!;
    expect(button().props.accessibilityState.checked).toBe(false);
    expect(StyleSheet.flatten(text().props.style).color).toBe(colors.text);
    await ReactTestRenderer.act(() => button().props.onPress());
    expect(button().props.accessibilityState.checked).toBe(true);
    expect(StyleSheet.flatten(text().props.style).color).toBe(colors.accent);
    await ReactTestRenderer.act(() => button().props.onPress());
    expect(button().props.accessibilityState.checked).toBe(false);
    expect(StyleSheet.flatten(text().props.style).color).toBe(colors.text);
  }
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test.each([
  ['Play', false],
  ['Shuffle', true],
])('%s starts the playlist and opens now playing', async (label, shuffle) => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<PlaylistDetailScreen />);
  });
  const text = renderer!.root.findAllByType(Text).find(node => node.props.children === label);
  let button = text?.parent;
  while (button && typeof button.props.onPress !== 'function') {
    button = button.parent;
  }
  expect(button).not.toBeNull();
  await ReactTestRenderer.act(async () => button!.props.onPress());
  expect(TrackPlayer.add).toHaveBeenCalled();
  expect(mockNavigation.navigate).toHaveBeenCalledWith('FullPlayer');
  expect(usePlayerStore.getState().shuffle).toBe(shuffle);
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('selecting a playlist song opens the player and preserves shuffle', async () => {
  usePlayerStore.setState({ shuffle: true });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<PlaylistDetailScreen />);
  });
  const rows = renderer!.root.findAllByType(TrackRow);
  await ReactTestRenderer.act(async () => rows[1].props.onPress());
  expect(mockNavigation.navigate).toHaveBeenCalledWith('FullPlayer');
  expect(usePlayerStore.getState().shuffle).toBe(true);
  expect(useQueueStore.getState().playlist?.order[0]).toBe('b');
  let advanced = false;
  await ReactTestRenderer.act(async () => {
    advanced = await playNextFromQueue();
  });
  expect(advanced).toBe(true);
  expect(useQueueStore.getState().playlist?.currentId).not.toBe('b');
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('playback errors are shown instead of opening the player', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  function TestButton() {
    const playAndOpen = usePlayAndOpen();
    return <Text onPress={() => playAndOpen(() => Promise.reject(new Error('Audio unavailable')))}>Play</Text>;
  }
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<TestButton />);
  });
  await ReactTestRenderer.act(async () => renderer!.root.findByType(Text).props.onPress());
  expect(alert).toHaveBeenCalledWith('Playback error', 'Audio unavailable');
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
  alert.mockRestore();
  await ReactTestRenderer.act(() => renderer!.unmount());
});

test('now playing options can edit and add the current track to a playlist', async () => {
  usePlaylistStore.setState({
    playlists: [{ id: 'p', name: 'Road trip', itemIds: [] }],
  });
  usePlayerStore.setState({ repeat: 'playlist' });
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<FullPlayerScreen />);
  });
  const root = renderer!.root;
  const text = root.findAllByType(Text).map(node => node.props.children);
  expect(text).toContain('Repeat');
  const options = root.findAll(node =>
    node.props.accessibilityLabel === 'Track options' && typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(() => options.props.onPress());
  const playlist = root.findAllByType(Text).find(node => node.props.children === 'Road trip');
  let playlistButton = playlist?.parent;
  while (playlistButton && typeof playlistButton.props.onPress !== 'function') {
    playlistButton = playlistButton.parent;
  }
  await ReactTestRenderer.act(() => playlistButton!.props.onPress());
  expect(usePlaylistStore.getState().playlists[0].itemIds).toContain('a');

  const edit = root.findAllByType(Text).find(node => node.props.children === 'Edit');
  let editButton = edit?.parent;
  while (editButton && typeof editButton.props.onPress !== 'function') {
    editButton = editButton.parent;
  }
  await ReactTestRenderer.act(() => editButton!.props.onPress());
  expect(mockNavigation.navigate).toHaveBeenCalledWith('EditItem', { id: 'a' });
  await ReactTestRenderer.act(() => renderer!.unmount());
});
