import type { AudioItem } from '../types/audio';
import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Tabs: undefined;
  FullPlayer: undefined;
  EditItem: { id: string };
};

export type PlaylistStackParamList = {
  PlaylistList: undefined;
  PlaylistDetail: { id: string };
};

export type TabParamList = {
  Home: undefined;
  Library: undefined;
  Playlists: NavigatorScreenParams<PlaylistStackParamList> | undefined;
};

export type LibraryFilter = AudioItem['category'] | 'all';
