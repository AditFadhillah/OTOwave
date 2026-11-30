/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { usePersistPosition } from './src/hooks/usePersistPosition';
import { useSleepTimer } from './src/hooks/useSleepTimer';
import { setupPlayer } from './src/services/PlaybackService';
import { colors } from './src/theme';

function PlaybackMonitor() {
  usePersistPosition();
  useSleepTimer();
  return null;
}

function App() {
  const [playerReady, setPlayerReady] = useState(false);

  // Children run their effects before the parent's, so nothing that touches
  // TrackPlayer may mount until setupPlayer has resolved.
  useEffect(() => {
    setupPlayer().then(() => setPlayerReady(true));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {playerReady && (
          <>
            <PlaybackMonitor />
            <RootNavigator />
          </>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

export default App;
