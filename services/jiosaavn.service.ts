// services/jiosaavn.service.ts

import { AlbumDetail as Album } from '@/types/albumDetails';
import { apiClient } from '@/configs/axios.config';
import { apiEndpoints } from '@/configs/endpoints';
import { Language } from '@/configs/languages';
import { STORAGE_KEYS } from './storage.service';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FeedItem, HomeShelf } from '@/types/feed';
import { saavnClient, withFallback } from './saavn.client';

const homeKey = (language: Language) => `${STORAGE_KEYS.HOME}:${language}`;

export interface Release {
  id: string;
  title: string;
  url: string;
  image: string;
  subtitle: string;
}

export interface Playlist {
  id: string;
  title: string;
  url: string;
  image: string;
  subtitle: string;
  followers: string;
}

export interface Chart {
  id: string;
  title: string;
  url: string;
  image: string;
  subtitle: string;
}

export interface Artist {
  id: string;
  name: string;
  url: string;
  image: string;
  fans: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

class JioSaavnService {
  async getNewReleases(): Promise<Release[]> {
    try {
      const response = await fetch(`${apiEndpoints.assistance}/new-releases`);
      const data: ApiResponse<Release[]> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch new releases');
    } catch (error) {
      console.error('Error fetching new releases:', error);
      throw error;
    }
  }

  async getTopPlaylists(): Promise<Playlist[]> {
    try {
      const response = await fetch(`${apiEndpoints.assistance}/top-playlists`);
      const data: ApiResponse<Playlist[]> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch top playlists');
    } catch (error) {
      console.error('Error fetching top playlists:', error);
      throw error;
    }
  }

  async getTopCharts(): Promise<Chart[]> {
    try {
      const response = await fetch(`${apiEndpoints.assistance}/top-charts`);
      const data: ApiResponse<Chart[]> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch top charts');
    } catch (error) {
      console.error('Error fetching top charts:', error);
      throw error;
    }
  }

  async getTopArtists(): Promise<Artist[]> {
    try {
      const response = await fetch(`${apiEndpoints.assistance}/top-artists`);
      const data: ApiResponse<Artist[]> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch top artists');
    } catch (error) {
      console.error('Error fetching top artists:', error);
      throw error;
    }
  }

  async getHomeShelves(language: Language): Promise<HomeShelf[]> {
    // Asked from the phone first: JioSaavn leaves shelves out for servers outside India.
    const shelves = await withFallback(
      () => saavnClient.homeShelves(language),
      async () => {
        const response = await apiClient.get<ApiResponse<{ allModules: HomeShelf[] }>>(`${apiEndpoints.assistance}/homepage`, {
          params: { language },
          timeout: 20_000,
        });
        return response.data.data?.allModules;
      }
    );
    if (!shelves?.length) throw new Error('The home feed is empty');
    AsyncStorage.setItem(homeKey(language), JSON.stringify(shelves)).catch(() => {});
    return shelves;
  }

  /** The last home feed that loaded, so the app opens with content even offline. */
  async getSavedHomeShelves(language: Language): Promise<HomeShelf[] | null> {
    const saved = await AsyncStorage.getItem(homeKey(language)).catch(() => null);
    return saved ? JSON.parse(saved) : null;
  }

  async getTopSearches(): Promise<FeedItem[]> {
    const response = await apiClient.get<ApiResponse<FeedItem[]>>(`${apiEndpoints.assistance}/top-searches`);
    return response.data.data;
  }

  async getPlaylistDetails(playlistUrl: string, page: number = 0, limit: number = 50): Promise<any> {
    try {
      const response = await fetch(
        `${apiEndpoints.base}/playlists?link=${encodeURIComponent(playlistUrl)}&page=${page}&limit=${limit}`
      );
      const data: ApiResponse<any> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch playlist details');
    } catch (error) {
      console.error('Error fetching playlist details:', error);
      throw error;
    }
  }

  async getAlbumById(albumId: string): Promise<Album> {
    const response = await fetch(`${apiEndpoints.base}/albums?id=${encodeURIComponent(albumId)}`);
    const data: ApiResponse<Album> = await response.json();
    if (!data.success) throw new Error('Failed to fetch album details');
    return data.data;
  }

  async getAlbumDetails(albumUrl: string): Promise<any> {
    try {
      const response = await fetch(
        `${apiEndpoints.base}/albums?link=${encodeURIComponent(albumUrl)}`
      );
      const data: ApiResponse<any> = await response.json();

      if (data.success) {
        return data.data;
      }
      throw new Error('Failed to fetch album details');
    } catch (error) {
      console.error('Error fetching album details:', error);
      throw error;
    }
  }
}

export const jioSaavnService = new JioSaavnService();
