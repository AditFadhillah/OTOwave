import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';
import { AudioItem } from '../types/audio';

// Upcoming tracks. Only "+" adds to it; tapping a track plays it without queueing.
interface QueueState {
  items: AudioItem[];
  // Tracks played from the queue since it last ran out. Used to refill it for playlist repeat.
  cycle: AudioItem[];
  expanded: boolean;
  playlist: { id: string; order: string[]; currentId: string } | null;
  setPlaylist: (playlist: QueueState['playlist']) => void;
  setExpanded: (expanded: boolean) => void;
  add: (item: AudioItem) => void;
  removeAt: (index: number) => void;
  removeById: (id: string) => void;
  setItems: (items: AudioItem[]) => void;
  clear: () => void;
  shuffle: () => void;
  takeNext: (repeatPlaylist: boolean) => AudioItem | undefined;
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const useQueueStore = create<QueueState>()(
  persist(
    (set, get) => ({
      items: [],
      cycle: [],
      expanded: false,
      playlist: null,
      setPlaylist: playlist => set({ playlist }),
      setExpanded: expanded => set({ expanded }),
      add: item => set(state => ({ items: [...state.items, item] })),
      removeAt: index =>
        set(state => ({ items: state.items.filter((_, i) => i !== index) })),
      removeById: id =>
        set(state => ({
          items: state.items.filter(item => item.id !== id),
          cycle: state.cycle.filter(item => item.id !== id),
        })),
      setItems: items => set({ items, cycle: [] }),
      clear: () => set({ items: [], cycle: [] }),
      shuffle: () => set(state => ({ items: shuffled(state.items) })),
      takeNext: repeatPlaylist => {
        let { items, cycle } = get();
        if (items.length === 0 && repeatPlaylist && cycle.length > 0) {
          items = cycle;
          cycle = [];
        }
        const [next, ...rest] = items;
        if (!next) {
          set({ items: [], cycle: repeatPlaylist ? cycle : [] });
          return undefined;
        }
        set({ items: rest, cycle: [...cycle, next] });
        return next;
      },
    }),
    {
      name: 'playQueue',
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: state => ({
        items: state.items,
        cycle: state.cycle,
        playlist: state.playlist,
      }),
    },
  ),
);
