import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

export function usePlayAndOpen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return async (play: () => Promise<void>) => {
    try {
      await play();
      navigation.navigate('FullPlayer');
    } catch (error) {
      Alert.alert('Playback error', error instanceof Error ? error.message : 'Could not play this track.');
    }
  };
}
