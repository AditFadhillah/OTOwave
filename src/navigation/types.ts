import type { AudioItem } from '../types/audio';

export type RootStackParamList = {
  Tabs: undefined;
  FullPlayer: undefined;
  EditItem: { id: string };
  PlaylistDetail: { id: string };
};

export type TabParamList = {
  Home: undefined;
  Library: undefined;
  Playlists: undefined;
};

export type LibraryFilter = AudioItem['category'] | 'all';
