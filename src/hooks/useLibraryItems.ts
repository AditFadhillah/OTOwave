import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { AudioItem } from '../types/audio';

export function useLibraryItems(): AudioItem[] {
  return useUserLibraryStore(s => s.items);
}
