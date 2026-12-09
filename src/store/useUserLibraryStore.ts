import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';
import { AudioItem } from '../types/audio';
import { useRecentStore } from './useRecentStore';
import { useLyricsStore } from './useLyricsStore';

export type AudioItemEdits = Partial<Pick<AudioItem, 'title' | 'artist' | 'album' | 'category' | 'startAt'>>;

interface UserLibraryState {
  items: AudioItem[];
  addItems: (items: AudioItem[]) => void;
  updateItem: (id: string, edits: AudioItemEdits) => void;
  removeItem: (id: string) => void;
}

export const useUserLibraryStore = create<UserLibraryState>()(
  persist(
    set => ({
      items: [],
      addItems: newItems =>
        set(state => ({ items: [...state.items, ...newItems] })),
      updateItem: (id, edits) =>
        set(state => ({
          items: state.items.map(item => (item.id === id ? { ...item, ...edits } : item)),
        })),
      removeItem: id => {
        set(state => ({ items: state.items.filter(item => item.id !== id) }));
        useRecentStore.getState().remove({ type: 'track', id });
        useLyricsStore.getState().removeLyrics(id);
      },
    }),
    {
      name: 'userLibrary',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
