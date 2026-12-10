import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { AudioItem } from '../types/audio';

export function useLibraryItems(): AudioItem[] {
  const items = useUserLibraryStore(s => s.items);
  return items.filter(item => !item.missing);
}
