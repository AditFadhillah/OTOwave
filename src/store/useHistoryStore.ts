import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';

export const HISTORY_LIMIT = 5;

interface HistoryState {
  // Most recent first; the first entry is the track currently loaded.
  ids: string[];
  push: (id: string) => void;
  // Drops the current track and returns the one played before it.
  popPrevious: (isAvailable: (id: string) => boolean) => string | undefined;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      ids: [],
      push: id =>
        set(state =>
          state.ids[0] === id ? state : { ids: [id, ...state.ids].slice(0, HISTORY_LIMIT) },
        ),
      popPrevious: isAvailable => {
        const rest = get().ids.slice(1);
        const index = rest.findIndex(isAvailable);
        if (index === -1) {
          return undefined;
        }
        set({ ids: rest.slice(index) });
        return rest[index];
      },
    }),
    {
      name: 'playbackHistory',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
