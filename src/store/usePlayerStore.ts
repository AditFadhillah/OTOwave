import { create } from 'zustand';

export type RepeatSetting = 'off' | 'queue' | 'track';

interface PlayerState {
  rate: number;
  shuffle: boolean;
  repeat: RepeatSetting;
  sleepEndsAt: number | null; // epoch ms
  setRate: (rate: number) => void;
  setShuffle: (shuffle: boolean) => void;
  setRepeat: (repeat: RepeatSetting) => void;
  setSleepEndsAt: (sleepEndsAt: number | null) => void;
}

export const usePlayerStore = create<PlayerState>(set => ({
  rate: 1,
  shuffle: false,
  repeat: 'off',
  sleepEndsAt: null,
  setRate: rate => set({ rate }),
  setShuffle: shuffle => set({ shuffle }),
  setRepeat: repeat => set({ repeat }),
  setSleepEndsAt: sleepEndsAt => set({ sleepEndsAt }),
}));
