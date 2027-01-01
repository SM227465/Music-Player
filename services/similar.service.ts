import { apiClient } from '@/configs/axios.config';
import { apiEndpoints } from '@/configs/endpoints';
import { Song } from '@/types/searchSong';
import { uniqueSongs } from '@/utils/media';
import { artistService } from './artist.service';
import { jioSaavnService } from './jiosaavn.service';
import { saavnClient, withFallback } from './saavn.client';
import { songService } from './song.service';
import { settingsService } from './storage.service';

async function fromRadio(song: Song, isNew: (id: string) => boolean): Promise<Song[]> {
  // Asked from the phone first: JioSaavn's radio gives nothing to servers outside India.
  const ids = await withFallback(
    () => saavnClient.similarSongIds(song.id),
    async () => {
      const similar = await apiClient.get(`${apiEndpoints.assistance}/songs/${song.id}/similar`);
      return (similar.data.data as { id: string }[]).map(({ id }) => id);
    }
  );
  return songService.getSongsByIds(ids.filter(isNew));
}

async function fromArtist(song: Song, isNew: (id: string) => boolean): Promise<Song[]> {
  const artist = song.artists?.primary?.[0];
  if (!artist) return [];
  const { items } = await artistService.getArtistSongs(artist.id);
  return uniqueSongs(items).filter((item) => isNew(item.id));
}

/** The top chart in the listener's language, for songs with nothing similar and no others by the artist. */
async function fromChart(_: Song, isNew: (id: string) => boolean): Promise<Song[]> {
  const { language } = await settingsService.getSettings();
  const shelves = await jioSaavnService.getSavedHomeShelves(language);
  const chart = shelves?.find((shelf) => shelf.key === 'charts')?.items[0];
  if (!chart) return [];
  const playlist = await jioSaavnService.getPlaylistDetails(chart.url, 0, 30);
  return ((playlist?.songs ?? []) as Song[]).filter((item) => isNew(item.id));
}

/** Songs to play after `song`, skipping `exclude`. Falls back to the same artist, then the charts. Empty when offline. */
export async function getSimilarSongs(song: Song, exclude: Set<string>): Promise<Song[]> {
  const isNew = (id: string) => !exclude.has(id);
  for (const source of [fromRadio, fromArtist, fromChart]) {
    const songs = (await source(song, isNew).catch(() => [])).filter((item) => item.downloadUrl?.length > 0);
    if (songs.length > 0) return songs;
  }
  return [];
}
