import { AudioItem } from '../types/audio';

// Public test stream used for every sample item until a real library source exists.
const SAMPLE_URL =
  'https://storage.googleapis.com/exoplayer-test-media-0/play.mp3';

export const SAMPLE_LIBRARY: AudioItem[] = [
  {
    id: 'music-1',
    url: SAMPLE_URL,
    title: 'Sunrise Drive',
    artist: 'Sample Artist',
    album: 'Demo Album',
    duration: 0,
    category: 'music',
  },
  {
    id: 'music-2',
    url: SAMPLE_URL,
    title: 'Night Signal',
    artist: 'Sample Artist',
    album: 'Demo Album',
    duration: 0,
    category: 'music',
  },
  {
    id: 'music-3',
    url: SAMPLE_URL,
    title: 'Low Tide',
    artist: 'Another Artist',
    album: 'Second Album',
    duration: 0,
    category: 'music',
  },
  {
    id: 'podcast-1',
    url: SAMPLE_URL,
    title: 'Episode 1: Getting Started',
    artist: 'Sample Host',
    album: 'The OTOwave Show',
    duration: 0,
    category: 'podcast',
  },
  {
    id: 'audiobook-1',
    url: SAMPLE_URL,
    title: 'Chapter Test Book',
    artist: 'Sample Author',
    album: 'Sample Audiobook',
    duration: 0,
    category: 'audiobook',
    chapters: [
      { id: 'ch-1', title: 'Chapter 1', startTime: 0, endTime: 60 },
      { id: 'ch-2', title: 'Chapter 2', startTime: 60, endTime: 120 },
      { id: 'ch-3', title: 'Chapter 3', startTime: 120, endTime: 180 },
    ],
  },
];
