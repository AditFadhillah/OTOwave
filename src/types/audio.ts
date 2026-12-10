export type AudioCategory = 'music' | 'podcast' | 'audiobook';
export type AudioLabel = 'music' | 'podcast' | 'audiobook' | 'ringtone' | 'alarm' | 'notification' | 'recording' | 'other';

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
  startAt?: number; // Playback start in seconds
  category: AudioCategory;
  chapters?: Chapter[]; // For audiobooks/podcasts
  media?: MediaSource;
  fingerprint?: string;
  privateUrl?: string;
  missing?: boolean;
}
