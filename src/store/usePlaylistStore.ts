import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mmkvStateStorage } from '../storage/mmkv';
import { useRecentStore } from './useRecentStore';

// Playlists reference library items by id. A track can belong to many playlists.
export interface Playlist {
  id: string;
  name: string;
  itemIds: string[];
}

interface PlaylistState {
  playlists: Playlist[];
  createPlaylist: (name: string) => string;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addItem: (playlistId: string, itemId: string) => void;
  removeItem: (playlistId: string, itemId: string) => void;
  removeItemEverywhere: (itemId: string) => void;
}

export const usePlaylistStore = create<PlaylistState>()(
  persist(
    set => ({
      playlists: [],
      createPlaylist: name => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        set(state => ({ playlists: [...state.playlists, { id, name, itemIds: [] }] }));
        return id;
      },
      renamePlaylist: (id, name) =>
        set(state => ({
          playlists: state.playlists.map(p => (p.id === id ? { ...p, name } : p)),
        })),
      deletePlaylist: id => {
        set(state => ({ playlists: state.playlists.filter(p => p.id !== id) }));
        useRecentStore.getState().remove({ type: 'playlist', id });
      },
      addItem: (playlistId, itemId) =>
        set(state => ({
          playlists: state.playlists.map(p =>
            p.id === playlistId && !p.itemIds.includes(itemId)
              ? { ...p, itemIds: [...p.itemIds, itemId] }
              : p,
          ),
        })),
      removeItem: (playlistId, itemId) =>
        set(state => ({
          playlists: state.playlists.map(p =>
            p.id === playlistId
              ? { ...p, itemIds: p.itemIds.filter(id => id !== itemId) }
              : p,
          ),
        })),
      removeItemEverywhere: itemId =>
        set(state => ({
          playlists: state.playlists.map(p => ({
            ...p,
            itemIds: p.itemIds.filter(id => id !== itemId),
          })),
        })),
    }),
    {
      name: 'playlists',
      storage: createJSONStorage(() => mmkvStateStorage),
    },
  ),
);
