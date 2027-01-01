import { useCallback } from 'react';

import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { songService } from '@/services/song.service';
import { FeedItem } from '@/types/feed';
import { queryClient } from '@/utils/queryClient';

/** Opens an album, playlist or artist from the home feed, or plays a song from it. */
export function useOpenItem() {
  const { playAudio } = usePlayer();
  const { openDetail, toast } = useUI();

  return useCallback(
    async (item: FeedItem) => {
      if (item.type === 'album') return openDetail({ type: 'album', id: item.id });
      if (item.type === 'playlist') return openDetail({ type: 'playlist', url: item.url });
      if (item.type === 'artist') return openDetail({ type: 'artist', id: item.id });
      try {
        const response = await queryClient.fetchQuery({
          queryKey: ['song-details', item.id],
          queryFn: () => songService.getSongDetails(item.id),
          staleTime: 60 * 60 * 1000,
        });
        if (!response.data?.[0]) throw new Error('Song not found');
        await playAudio(response.data[0]);
      } catch {
        toast('Could not load that song. Try again.');
      }
    },
    [openDetail, playAudio, toast]
  );
}
