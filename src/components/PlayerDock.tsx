import { useEffect } from 'react';
import { View } from 'react-native';
import { useActiveTrack } from 'react-native-track-player';
import { refreshQueue } from '../services/playerController';
import { MiniPlayer } from './MiniPlayer';
import { QueuePanel } from './QueuePanel';

// Queue panel sits above the mini player; both stay in sync with the native queue.
export function PlayerDock() {
  const activeId = useActiveTrack()?.id;

  useEffect(() => {
    refreshQueue();
  }, [activeId]);

  return (
    <View>
      <QueuePanel />
      <MiniPlayer />
    </View>
  );
}
