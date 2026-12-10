import { useEffect, useState } from 'react';
import { getEmbeddedArtwork } from '../services/mediaLibrary';
import type { AudioItem } from '../types/audio';

export function useTrackArtwork(item: AudioItem | undefined): string | undefined {
  const [embedded, setEmbedded] = useState<string | undefined>();
  const artwork = item?.artwork;
  useEffect(() => {
    let active = true;
    setEmbedded(undefined);
    if (item?.media && !artwork) {
      getEmbeddedArtwork(item).then(
        result => { if (active) setEmbedded(result ?? undefined); },
        error => { console.warn('Could not read embedded artwork:', error); },
      );
    }
    return () => { active = false; };
  }, [item, artwork]);
  return artwork ?? embedded;
}
