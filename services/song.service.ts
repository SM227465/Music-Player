import { apiClient } from '@/configs/axios.config';
import { Song } from '@/types/searchSong';
import { SongDetailResponse } from '@/types/songDetails';

export const songService = {
  getSongDetails: async (songId: string): Promise<SongDetailResponse> => {
    const response = await apiClient.get(`/songs/${songId}`);
    return response.data;
  },

  /** Playable songs in the order of `ids`. Any that no longer exist are left out. */
  async getSongsByIds(ids: string[]): Promise<Song[]> {
    if (ids.length === 0) return [];
    const response = await apiClient.get('/songs', { params: { ids: ids.join(',') } });
    const byId = new Map((response.data.data as Song[]).map((song) => [song.id, song]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  },
};
