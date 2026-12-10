import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
  type FileToCopy,
  type NonEmptyArray,
} from '@react-native-documents/picker';
import { AudioCategory, AudioItem } from '../types/audio';

// Copies picked files into app storage so they stay playable after the picker permission expires.
export async function pickLocalAudio(category: AudioCategory): Promise<AudioItem[] | null> {
  let picked;
  try {
    picked = await pick({
      type: [types.audio],
      allowMultiSelection: true,
      mode: 'import',
    });
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
      return null;
    }
    throw error;
  }

  const timestamp = Date.now();
  const files = picked.map((file, index) => ({
    uri: file.uri,
    fileName: `${timestamp}-${index}-${file.name ?? 'audio'}`.replace(/[^A-Za-z0-9._-]/g, '_'),
  }));
  const copies = await keepLocalCopy({
    files: files as NonEmptyArray<FileToCopy>,
    destination: 'documentDirectory',
  });

  const items: AudioItem[] = [];
  copies.forEach((copy, index) => {
    if (copy.status !== 'success') {
      return;
    }
    const name = picked.find(file => file.uri === copy.sourceUri)?.name ?? 'Untitled';
    items.push({
      id: `local-${timestamp}-${index}`,
      url: copy.localUri,
      title: name.replace(/\.[^.]+$/, ''),
      artist: '',
      duration: 0,
      category,
      updatedAt: timestamp,
    });
  });
  return items;
}
