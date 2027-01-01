import { Song } from '@/types/searchSong';
import { decodeHtmlEntities } from './htmlDecode';

type ImageInput = string | { quality: string; url: string }[] | null | undefined;

/** Best available artwork URL for a list of API images or a raw image URL. */
export function getImageUrl(image: ImageInput, quality: '150x150' | '500x500' = '500x500'): string | undefined {
  if (!image) return undefined;
  const url =
    typeof image === 'string'
      ? image.replace(/(150x150|50x50)/, quality)
      : (image.find((img) => img.quality === quality) ?? image[image.length - 1])?.url;
  return url ? url.replace(/^http:/, 'https:') : undefined;
}

export function formatDuration(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

export function formatTotalDuration(songs: Song[]): string {
  const total = songs.reduce((sum, song) => sum + (song.duration || 0), 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}

export function formatCount(count: number | null | undefined): string {
  if (!count) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

export function getArtistNames(song: Pick<Song, 'artists'> | null | undefined): string {
  const artists = song?.artists?.primary?.length ? song.artists.primary : song?.artists?.all;
  return decodeHtmlEntities(artists?.map((artist) => artist.name).join(', ') || 'Unknown artist');
}

/** Drops repeats of a recording, which JioSaavn lists once for every compilation it appears on. */
export function uniqueSongs(songs: Song[]): Song[] {
  const seen = new Set<string>();
  return songs.filter((song) => {
    const artists = (song.artists?.primary ?? []).map((artist) => artist.name).sort().join();
    const key = `${song.name}|${artists}`.toLowerCase();
    return !seen.has(key) && seen.add(key);
  });
}

export const songTitle = (song: Pick<Song, 'name'>) => decodeHtmlEntities(song.name);

const QUALITY_ORDER = ['320kbps', '160kbps', '96kbps', '48kbps', '12kbps'];

/** URL for the preferred quality, falling back to the next lower one, then to anything. */
export function pickAudioUrl(song: Song, preferred: string = '320kbps'): string | undefined {
  const start = Math.max(0, QUALITY_ORDER.indexOf(preferred));
  for (const quality of QUALITY_ORDER.slice(start)) {
    const match = song.downloadUrl?.find((item) => item.quality === quality);
    if (match?.url) return match.url;
  }
  return song.downloadUrl?.find((item) => item.url)?.url;
}

export function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
