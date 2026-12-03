import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';

export interface RecentEntry {
  type: 'track' | 'playlist';
  id: string;
}

interface RecentState {
  entries: RecentEntry[];
  record: (entry: RecentEntry) => void;
  remove: (entry: RecentEntry) => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    set => ({
      entries: [],
      record: entry =>
        set(state => ({
          entries: [
            entry,
            ...state.entries.filter(item => item.type !== entry.type || item.id !== entry.id),
          ].slice(0, 6),
        })),
      remove: entry =>
        set(state => ({
          entries: state.entries.filter(item => item.type !== entry.type || item.id !== entry.id),
        })),
    }),
    {
      name: 'recentPlayback',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
