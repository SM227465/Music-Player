import { apiClient } from '@/configs/axios.config';
import { apiEndpoints } from '@/configs/endpoints';

export interface LyricLine {
  /** Seconds from the start of the song. */
  time: number;
  /** Blank where the singing stops. */
  text: string;
  /** Only for songs with word-by-word times. Each part ends with a space, unless the next one continues the word. */
  words?: { time: number; text: string }[];
}

export interface Lyrics {
  lyrics: string;
  /** Null when only plain text is available. */
  synced: LyricLine[] | null;
  copyright: string;
}

export const lyricsService = {
  /** Null when the song has no lyrics. Throws when they could not be loaded. */
  async getLyrics(songId: string): Promise<Lyrics | null> {
    const response = await apiClient.get(`${apiEndpoints.assistance}/songs/${songId}/lyrics`, {
      timeout: 20_000,
      validateStatus: (status) => status === 200 || status === 404,
    });
    return response.status === 200 ? response.data.data : null;
  },
};
