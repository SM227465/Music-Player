import React from 'react';
import { ScrollView, Share } from 'react-native';

import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { useDownloads, useFavorites, useSettings } from '@/hooks/useStorage';
import { Song } from '@/types/searchSong';
import { getArtistNames, pickAudioUrl, songTitle } from '@/utils/media';
import { MenuRow } from './MenuRow';

export function SongOptionsSheet({ song }: { song: Song }) {
  const { openSheet, closeSheet, openDetail, toast } = useUI();
  const { playAfterCurrent, addToQueue } = usePlayer();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isDownloaded, downloadSong, deleteSong } = useDownloads();
  const { settings } = useSettings();

  const title = songTitle(song);
  const liked = isFavorite(song.id);
  const downloaded = isDownloaded(song.id);
  const artist = song.artists?.primary?.[0];

  const closeThen = (action: () => void) => () => {
    closeSheet();
    action();
  };

  const download = async () => {
    const url = pickAudioUrl(song, settings?.downloadQuality);
    if (!url) return toast(`"${title}" can't be downloaded`);
    toast(`Downloading "${title}"`);
    try {
      await downloadSong(song, url);
      toast(`Downloaded "${title}"`);
    } catch (error) {
      toast(error instanceof Error && error.message.startsWith('Storage limit') ? error.message : 'Download failed. Try again.');
    }
  };

  const removeDownload = async () => {
    try {
      await deleteSong(song.id);
      toast('Download removed');
    } catch {
      toast('Could not remove the download');
    }
  };

  const share = () => {
    Share.share({ title, message: `${title} by ${getArtistNames(song)}\n${song.url}` }).catch(() => {});
  };

  return (
    <ScrollView bounces={false}>
      <MenuRow
        icon={liked ? 'heart' : 'heart-outline'}
        label={liked ? 'Remove from favorites' : 'Add to favorites'}
        selected={liked}
        onPress={closeThen(() => toggleFavorite(song))}
      />
      <MenuRow icon="play-forward-outline" label="Play next" onPress={closeThen(() => { playAfterCurrent(song); toast('Playing next'); })} />
      <MenuRow icon="list" label="Add to queue" onPress={closeThen(() => { addToQueue(song); toast('Added to queue'); })} />
      <MenuRow icon="add-circle-outline" label="Add to playlist" onPress={() => openSheet({ type: 'addToPlaylist', song })} />
      <MenuRow
        icon={downloaded ? 'trash-outline' : 'download-outline'}
        label={downloaded ? 'Remove download' : 'Download'}
        onPress={closeThen(downloaded ? removeDownload : download)}
      />
      {artist && <MenuRow icon="person-outline" label="Go to artist" onPress={() => openDetail({ type: 'artist', id: artist.id })} />}
      {song.album?.id && <MenuRow icon="albums-outline" label="Go to album" onPress={() => openDetail({ type: 'album', id: song.album.id })} />}
      <MenuRow icon="share-social-outline" label="Share" onPress={share} />
    </ScrollView>
  );
}
