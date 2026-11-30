import { useEffect } from 'react';
import TrackPlayer from 'react-native-track-player';
import { usePlayerStore } from '../store/usePlayerStore';

const FADE_MS = 10_000;
const TICK_MS = 1000;

// Pauses playback when the sleep time is reached, fading volume over the last 10 seconds.
// JS timers may be throttled while the screen is off.
export function useSleepTimer(): void {
  const sleepEndsAt = usePlayerStore(s => s.sleepEndsAt);
  const setSleepEndsAt = usePlayerStore(s => s.setSleepEndsAt);

  useEffect(() => {
    if (sleepEndsAt === null) {
      return;
    }

    const id = setInterval(async () => {
      const remaining = sleepEndsAt - Date.now();
      if (remaining <= 0) {
        setSleepEndsAt(null);
        await TrackPlayer.pause();
        return;
      }
      if (remaining < FADE_MS) {
        await TrackPlayer.setVolume(remaining / FADE_MS);
      }
    }, TICK_MS);

    return () => {
      clearInterval(id);
      TrackPlayer.setVolume(1);
    };
  }, [sleepEndsAt, setSleepEndsAt]);
}
