import type { AudioItem } from '../types/audio';

export type LibrarySort = 'original' | 'title' | 'recent' | 'artist' | 'duration';

function compareTitle(a: AudioItem, b: AudioItem): number {
  return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
}

export function sortLibrary(items: AudioItem[], sort: LibrarySort): AudioItem[] {
  if (sort === 'original') {
    return items;
  }
  return [...items].sort((a, b) => {
    let order = 0;
    if (sort === 'recent') {
      // Android MediaStore DATE_MODIFIED is in seconds.
      order = Math.max(b.updatedAt ?? 0, (b.media?.modified ?? 0) * 1000)
        - Math.max(a.updatedAt ?? 0, (a.media?.modified ?? 0) * 1000);
    } else if (sort === 'artist') {
      const artistA = a.artist.trim();
      const artistB = b.artist.trim();
      order = Number(!artistA) - Number(!artistB)
        || artistA.localeCompare(artistB, undefined, { sensitivity: 'base' });
    } else if (sort === 'duration') {
      const durationA = a.duration > 0 ? a.duration : Infinity;
      const durationB = b.duration > 0 ? b.duration : Infinity;
      order = durationA === durationB ? 0 : durationA - durationB;
    }
    return order || compareTitle(a, b);
  });
}
