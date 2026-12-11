import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTrackArtwork } from '../hooks/useTrackArtwork';
import type { AudioItem } from '../types/audio';
import { colors } from '../theme';
import { LibraryIcon, PlaylistIcon } from './icons';

export function ArtworkTile({ item, iconSize = 28 }: { item?: AudioItem; iconSize?: number }) {
  const artwork = useTrackArtwork(item);
  const [failedArtwork, setFailedArtwork] = useState<string>();

  return (
    <View style={styles.artworkTile} testID="recent-artwork-tile">
      {artwork && artwork !== failedArtwork ? (
        <Image source={{ uri: artwork }} style={styles.artworkImage}
          onError={() => setFailedArtwork(artwork)} accessible={false} />
      ) : (
        <LibraryIcon size={iconSize} color={colors.textMuted} />
      )}
    </View>
  );
}

export function PlaylistArtwork({ items, iconSize = 28, emptyIconSize = 36 }: {
  items: (AudioItem | undefined)[];
  iconSize?: number;
  emptyIconSize?: number;
}) {
  if (!items.length) {
    return <View style={styles.artworkTile}><PlaylistIcon size={emptyIconSize} color={colors.textMuted} /></View>;
  }
  return (
    <View style={styles.collage} testID="playlist-artwork">
      {Array.from({ length: 4 }, (_, index) => (
        <View key={index} style={styles.collageCell}>
          <ArtworkTile item={items[index]} iconSize={iconSize} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  artworkTile: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  collage: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  collageCell: {
    width: '50%',
    height: '50%',
  },
});
