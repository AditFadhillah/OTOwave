import { NativeModules } from 'react-native';

interface AudioMetadataModule {
  getDuration: (url: string) => Promise<number>;
}

export async function getAudioDuration(url: string): Promise<number> {
  const module: AudioMetadataModule | undefined = NativeModules.AudioMetadata;
  if (!module) {
    throw new Error('Audio metadata is unavailable on this device.');
  }
  const duration = await module.getDuration(url);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('The audio duration is unavailable.');
  }
  return duration;
}
