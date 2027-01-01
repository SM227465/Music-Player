import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { lyricsService } from '@/services/lyrics.service';
import { Page } from '@/services/saavn.client';
import { searchService } from '@/services/search.service';

/** Two letters, so short names like "KK" can be found. */
export const MIN_QUERY_LENGTH = 2;

const FIVE_MINUTES = 5 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** The top result for a search, and the names used to correct its spelling. */
export const useSearchOverview = (query: string) =>
  useQuery({
    queryKey: ['search', 'overview', query],
    queryFn: () => searchService.overview(query),
    enabled: query.length >= MIN_QUERY_LENGTH,
    staleTime: FIVE_MINUTES,
    retry: false, // results wait for this, and work without it
  });

function useSearchPages<T>(kind: string, query: string, load: (query: string, page: number) => Promise<Page<T>>) {
  return useInfiniteQuery({
    queryKey: ['search', kind, query],
    queryFn: ({ pageParam }) => load(query, pageParam),
    getNextPageParam: (lastPage, allPages) => (lastPage.hasMore ? allPages.length + 1 : undefined),
    enabled: query.length >= MIN_QUERY_LENGTH,
    staleTime: FIVE_MINUTES,
    initialPageParam: 1,
  });
}

export const useSearchSongs = (query: string) => useSearchPages('songs', query, searchService.songs);
export const useSearchAlbums = (query: string) => useSearchPages('albums', query, searchService.albums);
export const useSearchArtists = (query: string) => useSearchPages('artists', query, searchService.artists);
export const useSearchPlaylists = (query: string) => useSearchPages('playlists', query, searchService.playlists);

export const useLyrics = (songId: string, enabled = true) =>
  useQuery({
    queryKey: ['lyrics', songId],
    queryFn: () => lyricsService.getLyrics(songId),
    enabled: enabled && !!songId,
    staleTime: ONE_HOUR,
  });
