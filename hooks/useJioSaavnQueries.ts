// hooks/useJioSaavnQueries.ts
import { artistService } from '@/services/artist.service';
import { jioSaavnService } from '@/services/jiosaavn.service';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { useSettings } from './useStorage';

export const useNewReleases = () => {
  return useQuery({
    queryKey: ['newReleases'],
    queryFn: () => jioSaavnService.getNewReleases(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useTopPlaylists = () => {
  return useQuery({
    queryKey: ['topPlaylists'],
    queryFn: () => jioSaavnService.getTopPlaylists(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useTopCharts = () => {
  return useQuery({
    queryKey: ['topCharts'],
    queryFn: () => jioSaavnService.getTopCharts(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useTopArtists = () => {
  return useQuery({
    queryKey: ['topArtists'],
    queryFn: () => jioSaavnService.getTopArtists(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const usePlaylistDetails = (playlistUrl: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['playlistDetails', playlistUrl],
    queryFn: () => jioSaavnService.getPlaylistDetails(playlistUrl, 0, 1000),
    enabled: enabled && !!playlistUrl,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const usePlaylistDetailsInfinite = (playlistUrl: string, enabled: boolean = true) => {
  return useInfiniteQuery({
    queryKey: ['playlistDetails', 'infinite', playlistUrl],
    queryFn: ({ pageParam = 0 }) => jioSaavnService.getPlaylistDetails(playlistUrl, pageParam, 50),
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage?.songCount || 0;
      const currentCount = allPages.reduce((acc, page) => acc + (page?.songs?.length || 0), 0);
      const hasMore = currentCount < total;
      return hasMore ? allPages.length : undefined;
    },
    enabled: enabled && !!playlistUrl,
    staleTime: 1000 * 60 * 10, // 10 minutes
    initialPageParam: 0,
  });
};

export const useAlbumDetails = (albumUrl: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['albumDetails', albumUrl],
    queryFn: () => jioSaavnService.getAlbumDetails(albumUrl),
    enabled: enabled && !!albumUrl,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useAlbumById = (albumId: string) => {
  return useQuery({
    queryKey: ['album', albumId],
    queryFn: () => jioSaavnService.getAlbumById(albumId),
    enabled: !!albumId,
    staleTime: 1000 * 60 * 10,
  });
};

export const useArtistDetails = (artistId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['artistDetails', artistId],
    queryFn: () => artistService.getArtistDetails(artistId),
    enabled: enabled && !!artistId,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

// Infinite scroll hooks for artist songs and albums
export const useArtistSongsInfinite = (
  artistId: string,
  sortBy: string = 'popularity',
  sortOrder: string = 'desc',
  enabled: boolean = true
) => {
  return useInfiniteQuery({
    queryKey: ['artistSongs', 'infinite', artistId, sortBy, sortOrder],
    queryFn: ({ pageParam = 0 }) => artistService.getArtistSongs(artistId, pageParam, sortBy, sortOrder),
    getNextPageParam: (lastPage, allPages) => (lastPage.hasMore ? allPages.length : undefined),
    enabled: enabled && !!artistId,
    staleTime: 1000 * 60 * 10, // 10 minutes
    initialPageParam: 0,
  });
};

export const useArtistAlbumsInfinite = (
  artistId: string,
  sortBy: string = 'popularity',
  sortOrder: string = 'desc',
  enabled: boolean = true
) => {
  return useInfiniteQuery({
    queryKey: ['artistAlbums', 'infinite', artistId, sortBy, sortOrder],
    queryFn: ({ pageParam = 0 }) => artistService.getArtistAlbums(artistId, pageParam, sortBy, sortOrder),
    getNextPageParam: (lastPage, allPages) => (lastPage.hasMore ? allPages.length : undefined),
    enabled: enabled && !!artistId,
    staleTime: 1000 * 60 * 10, // 10 minutes
    initialPageParam: 0,
  });
};

/** Home shelves in the chosen language. Shows the last saved copy while loading, or when offline. */
export const useHomeShelves = () => {
  const { settings } = useSettings();
  const language = settings?.language;
  const live = useQuery({
    queryKey: ['home', language],
    queryFn: () => jioSaavnService.getHomeShelves(language!),
    enabled: !!language,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  const saved = useQuery({
    queryKey: ['home', 'saved', language],
    queryFn: () => jioSaavnService.getSavedHomeShelves(language!),
    enabled: !!language,
    staleTime: Infinity,
  });

  const shelves = live.data ?? saved.data ?? undefined;
  return { language, shelves, isLoading: !shelves && !live.isError, isError: !shelves && live.isError, refetch: live.refetch };
};

/** Empty when they can't be loaded, since Search works without them. */
export const useTopSearches = () => {
  const { data = [] } = useQuery({
    queryKey: ['topSearches'],
    queryFn: () => jioSaavnService.getTopSearches(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
  return data;
};
