import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';

interface LyricsState {
  lyrics: Record<string, string>;
  setLyrics: (id: string, text: string) => void;
  removeLyrics: (id: string) => void;
}

export const useLyricsStore = create<LyricsState>()(
  persist(
    set => ({
      lyrics: {},
      setLyrics: (id, text) =>
        set(state => {
          const lyrics = { ...state.lyrics };
          if (text.trim()) {
            lyrics[id] = text;
          } else {
            delete lyrics[id];
          }
          return { lyrics };
        }),
      removeLyrics: id =>
        set(state => {
          const lyrics = { ...state.lyrics };
          delete lyrics[id];
          return { lyrics };
        }),
    }),
    {
      name: 'lyrics',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
