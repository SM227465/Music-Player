import { apiClient } from '@/configs/axios.config';
import { AlbumResult } from '@/types/albumSearch';
import { ArtistResult } from '@/types/artistSearch';
import { FeedItem } from '@/types/feed';
import { GlobalResultsData } from '@/types/globalSearch';
import { Song } from '@/types/searchSong';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { getImageUrl } from '@/utils/media';
import { pickTopResult, SearchNames } from '@/utils/searchCorrection';
import { Page, saavnClient, toFeedItem, withFallback } from './saavn.client';
import { songService } from './song.service';

const PAGE_SIZE = 20;

export interface SearchOverview {
  /** JioSaavn's best guess at what was meant. */
  top: FeedItem | null;
  names: SearchNames;
}

async function publicPage<T>(path: string, query: string, page: number): Promise<Page<T>> {
  const response = await apiClient.get(`/search/${path}`, { params: { query, page, limit: PAGE_SIZE } });
  const items: T[] = response.data.data?.results ?? [];
  return { items, hasMore: items.length === PAGE_SIZE };
}

const publicFeedItem = (item: GlobalResultsData['topQuery']['results'][number]): FeedItem => ({
  id: item.id,
  type: item.type,
  title: decodeHtmlEntities(item.title),
  url: item.url ?? '',
  image: getImageUrl(item.image) ?? '',
});

const titles = (items: { title: string }[] = []) => items.map((item) => decodeHtmlEntities(item.title));

export const searchService = {
  overview: (query: string): Promise<SearchOverview> =>
    withFallback(
      async () => {
        const { topquery, songs, albums, artists } = await saavnClient.suggestions(query);
        const items = [songs, albums].flatMap((group) => (group?.data ?? []).map(toFeedItem));
        const top = topquery?.data?.[0];
        return {
          top: pickTopResult(query, top && toFeedItem(top), items),
          names: { top: titles(topquery?.data)[0], titles: [...titles(songs?.data), ...titles(albums?.data)], artists: titles(artists?.data) },
        };
      },
      async () => {
        const response = await apiClient.get('/search', { params: { query } });
        const { topQuery, songs, albums, artists } = response.data.data as GlobalResultsData;
        const [top] = topQuery.results.map(publicFeedItem);
        const items = [songs, albums].flatMap((group) => group.results.map(publicFeedItem));
        return {
          top: pickTopResult(query, top, items),
          names: { top: titles(topQuery.results)[0], titles: [...titles(songs.results), ...titles(albums.results)], artists: titles(artists.results) },
        };
      }
    ),

  songs: (query: string, page: number): Promise<Page<Song>> =>
    withFallback(
      async () => {
        const { items, hasMore } = await saavnClient.songIds(query, page);
        return { items: await songService.getSongsByIds(items), hasMore };
      },
      () => publicPage<Song>('songs', query, page)
    ),

  albums: (query: string, page: number): Promise<Page<AlbumResult>> =>
    withFallback(
      () => saavnClient.albums(query, page),
      () => publicPage<AlbumResult>('albums', query, page)
    ),

  artists: (query: string, page: number): Promise<Page<ArtistResult>> =>
    withFallback(
      () => saavnClient.artists(query, page),
      () => publicPage<ArtistResult>('artists', query, page)
    ),

  playlists: (query: string, page: number): Promise<Page<FeedItem>> =>
    withFallback(
      () => saavnClient.playlists(query, page),
      async () => {
        const { items, hasMore } = await publicPage<{ id: string; name: string; url: string; image: { quality: string; url: string }[] }>('playlists', query, page);
        return { items: items.map((item) => ({ id: item.id, type: 'playlist', title: decodeHtmlEntities(item.name), url: item.url, image: getImageUrl(item.image) ?? '' })), hasMore };
      }
    ),
};
