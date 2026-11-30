import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';
import { AudioItem } from '../types/audio';

interface UserLibraryState {
  items: AudioItem[];
  addItems: (items: AudioItem[]) => void;
}

export const useUserLibraryStore = create<UserLibraryState>()(
  persist(
    set => ({
      items: [],
      addItems: newItems =>
        set(state => ({ items: [...state.items, ...newItems] })),
    }),
    {
      name: 'userLibrary',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
