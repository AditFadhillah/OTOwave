import { View } from 'react-native';
import { MiniPlayer } from './MiniPlayer';
import { QueuePanel } from './QueuePanel';

// Queue panel sits above the mini player.
export function PlayerDock() {
  return (
    <View>
      <QueuePanel />
      <MiniPlayer />
    </View>
  );
}
