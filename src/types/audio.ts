export const AUDIO_CATEGORY_OPTIONS = [
  { value: 'music', label: 'Music' },
  { value: 'podcast', label: 'Podcast' },
  { value: 'audiobook', label: 'Audiobook' },
  { value: 'recording', label: 'Recording' },
  { value: 'notification', label: 'Notification' },
  { value: 'ringtone', label: 'Ringtone' },
  { value: 'alarm', label: 'Alarm' },
  { value: 'other', label: 'Other' },
] as const;
export type AudioCategory = typeof AUDIO_CATEGORY_OPTIONS[number]['value'];
export type AudioLabel = AudioCategory;

export function isAudioCategory(value: unknown): value is AudioCategory {
  return typeof value === 'string' && AUDIO_CATEGORY_OPTIONS.some(category => category.value === value);
}

export function resumesPlayback(category: AudioCategory): boolean {
  return category === 'podcast' || category === 'audiobook';
}

export interface MediaSource {
  uri: string;
  fingerprint: string;
  volume: string;
  modified: number;
  label: AudioLabel;
}

export interface Chapter {
  id: string;
  title: string;
  startTime: number; // seconds
  endTime: number; // seconds
}

export interface AudioItem {
  id: string;
  url: string; // Remote stream or local file:// path
  title: string;
  artist: string; // Artist, podcast host, or book author
  album?: string; // Album, podcast show, or book title
  artwork?: string; // Cover art URL
  duration: number; // Total seconds; 0 when not known yet
  updatedAt?: number; // Last import or in-app edit, epoch milliseconds
  startAt?: number; // Playback start in seconds
  category: AudioCategory;
  chapters?: Chapter[]; // For audiobooks/podcasts
  media?: MediaSource;
  fingerprint?: string;
  privateUrl?: string;
  missing?: boolean;
}
