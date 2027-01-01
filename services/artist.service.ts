import { apiClient } from '@/configs/axios.config';
import { AlbumResult } from '@/types/albumSearch';
import { ArtistDetailResponse } from '@/types/artistDetails';
import { Song } from '@/types/searchSong';
import { Page, saavnClient, withFallback } from './saavn.client';
import { songService } from './song.service';

async function publicPage<T>(artistId: string, kind: 'songs' | 'albums', page: number, sortBy: string, sortOrder: string): Promise<Page<T>> {
  const response = await apiClient.get(`/artists/${artistId}/${kind}`, { params: { page, sortBy, sortOrder } });
  const items: T[] = response.data.data?.[kind] ?? [];
  return { items, hasMore: items.length > 0 && (page + 1) * items.length < (response.data.data?.total ?? 0) };
}

export const artistService = {
  getArtistDetails: async (artistId: string): Promise<ArtistDetailResponse> => {
    const response = await apiClient.get(`/artists/${artistId}`);
    return response.data;
  },

  /** `page` starts at 0. */
  getArtistSongs: (artistId: string, page = 0, sortBy = 'popularity', sortOrder = 'desc'): Promise<Page<Song>> =>
    withFallback(
      async () => {
        const { items, hasMore } = await saavnClient.artistSongIds(artistId, page, sortBy, sortOrder);
        return { items: await songService.getSongsByIds(items), hasMore };
      },
      () => publicPage<Song>(artistId, 'songs', page, sortBy, sortOrder)
    ),

  getArtistAlbums: (artistId: string, page = 0, sortBy = 'popularity', sortOrder = 'desc'): Promise<Page<AlbumResult>> =>
    withFallback(
      () => saavnClient.artistAlbums(artistId, page, sortBy, sortOrder),
      () => publicPage<AlbumResult>(artistId, 'albums', page, sortBy, sortOrder)
    ),
};
