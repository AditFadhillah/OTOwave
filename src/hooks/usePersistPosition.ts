import { useCallback, useEffect } from 'react';
import TrackPlayer, { State, usePlaybackState } from 'react-native-track-player';
import { useLibraryStore } from '../store/useLibraryStore';
import { useUserLibraryStore } from '../store/useUserLibraryStore';
import { resumesPlayback } from '../types/audio';

const SAVE_INTERVAL_MS = 5000;

// Saves podcast and audiobook positions periodically and whenever playback pauses or stops.
export function usePersistPosition(): void {
  const setPosition = useLibraryStore(s => s.setPosition);
  const { state } = usePlaybackState();

  const save = useCallback(async () => {
    const track = await TrackPlayer.getActiveTrack();
    if (!track?.id) {
      return;
    }
    const item = useUserLibraryStore.getState().items.find(i => i.id === track.id);
    if (!item || !resumesPlayback(item.category)) {
      return;
    }
    const { position, duration } = await TrackPlayer.getProgress();
    const atEnd = duration > 0 && position >= duration - 1;
    setPosition(track.id, atEnd ? 0 : position);
  }, [setPosition]);

  useEffect(() => {
    const id = setInterval(save, SAVE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [save]);

  useEffect(() => {
    if (state === State.Paused || state === State.Stopped) {
      save();
    }
  }, [state, save]);
}
