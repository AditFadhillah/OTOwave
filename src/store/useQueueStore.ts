import { create } from 'zustand';
import type { Track } from 'react-native-track-player';

// Mirror of the native RNTP queue, refreshed by playerController after each change.
interface QueueState {
  tracks: Track[];
  expanded: boolean;
  setTracks: (tracks: Track[]) => void;
  setExpanded: (expanded: boolean) => void;
}

export const useQueueStore = create<QueueState>()(set => ({
  tracks: [],
  expanded: false,
  setTracks: tracks => set({ tracks }),
  setExpanded: expanded => set({ expanded }),
}));
