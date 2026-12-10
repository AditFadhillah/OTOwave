import { sortLibrary } from '../src/utils/sortLibrary';
import type { AudioItem } from '../src/types/audio';

const item = (id: string, values: Partial<AudioItem> = {}): AudioItem => ({
  id,
  url: id,
  title: id,
  artist: '',
  duration: 0,
  category: 'music',
  ...values,
});

test('sorts titles without changing the source order', () => {
  const items = [item('z'), item('a'), item('B')];
  expect(sortLibrary(items, 'title').map(track => track.id)).toEqual(['a', 'B', 'z']);
  expect(items.map(track => track.id)).toEqual(['z', 'a', 'B']);
  expect(sortLibrary(items, 'original')).toBe(items);
});

test('sorts newest file modification or in-app edit first, with unknown dates last', () => {
  const media = { uri: 'x', fingerprint: 'x', volume: 'x', label: 'music' as const, modified: 100 };
  const items = [
    item('unknown'),
    item('file', { media }),
    item('edited', { media: { ...media, modified: 1 }, updatedAt: 200_000 }),
    item('imported', { updatedAt: 150_000 }),
  ];
  expect(sortLibrary(items, 'recent').map(track => track.id)).toEqual(['edited', 'imported', 'file', 'unknown']);
});

test('sorts known artists before missing artists and uses titles to break ties', () => {
  const items = [
    item('no artist', { artist: '  ' }),
    item('z', { artist: 'Artist' }),
    item('a', { artist: 'artist' }),
    item('b', { artist: 'Another' }),
  ];
  expect(sortLibrary(items, 'artist').map(track => track.id)).toEqual(['b', 'a', 'z', 'no artist']);
});

test('sorts known lengths shortest first and unknown lengths last', () => {
  const items = [item('unknown'), item('long', { duration: 100 }), item('short', { duration: 10 })];
  expect(sortLibrary(items, 'duration').map(track => track.id)).toEqual(['short', 'long', 'unknown']);
});
