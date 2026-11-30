import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { SAMPLE_LIBRARY } from '../data/sampleLibrary';
import { AudioItem } from '../types/audio';

export function useLibraryItems(): AudioItem[] {
  const userItems = useUserLibraryStore(s => s.items);
  return [...SAMPLE_LIBRARY, ...userItems];
}
