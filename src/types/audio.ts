export type AudioCategory = 'music' | 'podcast' | 'audiobook';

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
}
