import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';

interface LibraryState {
  // Resume position in seconds, keyed by AudioItem.id
  positions: Record<string, number>;
  setPosition: (id: string, seconds: number) => void;
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    set => ({
      positions: {},
      setPosition: (id, seconds) =>
        set(state => ({ positions: { ...state.positions, [id]: seconds } })),
    }),
    {
      name: 'library',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
