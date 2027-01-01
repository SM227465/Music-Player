import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { borderRadius, fontSize, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { Detail, useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useAlbumById, useArtistAlbumsInfinite, useArtistDetails, useArtistSongsInfinite, usePlaylistDetailsInfinite } from '@/hooks/useJioSaavnQueries';
import { useFollowedArtists, usePlaylists } from '@/hooks/useStorage';
import { AlbumResult } from '@/types/albumSearch';
import { Song } from '@/types/searchSong';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { formatCount, formatTotalDuration, getArtistNames, getImageUrl, uniqueSongs } from '@/utils/media';
import { ChipRow, EmptyState, IconButton, PillButton } from '../glass/Controls';
import { MediaCard } from '../glass/MediaCard';
import { SongRow } from '../glass/SongRow';
import { SongListSkeleton } from '../ui/Skeleton';
import { CollectionScreen } from './CollectionScreen';

const countSongs = (count: number) => `${count} ${count === 1 ? 'song' : 'songs'}`;

function DetailStatus({ isError, onRetry }: { isError: boolean; onRetry: () => void }) {
  const { top } = useChromeInsets();
  const { goBack } = useUI();
  return (
    <View style={{ paddingTop: top + spacing.xs }}>
      <IconButton icon="chevron-back" label="Go back" onPress={goBack} variant="glass" size={40} style={styles.back} />
      {isError ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="This didn't load"
          message="Check your connection and try again."
          action={<PillButton label="Try again" icon="refresh" variant="accent" onPress={onRetry} />}
        />
      ) : (
        <SongListSkeleton rows={10} />
      )}
    </View>
  );
}

function Loading({ visible }: { visible: boolean }) {
  const theme = useTheme();
  return visible ? <ActivityIndicator color={theme.accent.primary} style={styles.loading} /> : null;
}

function AlbumDetail({ id }: { id: string }) {
  const { playQueue } = usePlayer();
  const { data: album, isError, refetch } = useAlbumById(id);
  if (!album) return <DetailStatus isError={isError} onRetry={refetch} />;

  const songs = album.songs ?? [];
  const artists = getArtistNames(album);
  return (
    <CollectionScreen
      title={decodeHtmlEntities(album.name)}
      subtitle={[artists, album.year, countSongs(songs.length), formatTotalDuration(songs)].filter(Boolean).join(' · ')}
      uri={getImageUrl(album.image)}
      icon="albums"
      data={songs}
      keyExtractor={(song, index) => `${song.id}-${index}`}
      renderItem={({ item, index }) => <SongRow song={item} number={index + 1} onPress={() => playQueue(songs, index)} />}
      onPlay={() => playQueue(songs, 0)}
      onShuffle={() => playQueue(songs, 0, { shuffle: true })}
      empty={<EmptyState icon="albums-outline" title="No songs here" message="This album has no playable songs." />}
    />
  );
}

function PlaylistDetail({ url }: { url: string }) {
  const { playQueue, playAudio } = usePlayer();
  const { data, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = usePlaylistDetailsInfinite(url);
  const songs = useMemo<Song[]>(() => data?.pages.flatMap((page) => page?.songs ?? []) ?? [], [data]);
  const playlist = data?.pages[0];
  if (!playlist) return <DetailStatus isError={isError} onRetry={refetch} />;

  return (
    <CollectionScreen
      title={decodeHtmlEntities(playlist.name)}
      subtitle={countSongs(playlist.songCount || songs.length)}
      uri={getImageUrl(playlist.image)}
      icon="list"
      data={songs}
      keyExtractor={(song, index) => `${song.id}-${index}`}
      renderItem={({ item }) => <SongRow song={item} onPress={() => playAudio(item, songs)} />}
      onPlay={() => playQueue(songs, 0)}
      onShuffle={() => playQueue(songs, 0, { shuffle: true })}
      onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
      footer={<Loading visible={isFetchingNextPage} />}
      empty={<EmptyState icon="list" title="No songs here" message="This playlist has no playable songs." />}
    />
  );
}

function LocalPlaylistDetail({ id }: { id: string }) {
  const { playQueue, playAudio } = usePlayer();
  const { openSheet, goBack, setTab } = useUI();
  const { playlists, loading, removeSongFromPlaylist, deletePlaylist, refresh } = usePlaylists();
  const playlist = playlists.find((item) => item.id === id);
  if (!playlist) return <DetailStatus isError={!loading} onRetry={refresh} />;

  const { songs } = playlist;
  const name = playlist.name;
  return (
    <CollectionScreen
      title={name}
      subtitle={[playlist.description, countSongs(songs.length), songs.length > 0 && formatTotalDuration(songs)].filter(Boolean).join(' · ')}
      uri={getImageUrl(songs[0]?.image)}
      icon="list"
      data={songs}
      keyExtractor={(song) => song.id}
      renderItem={({ item }) => (
        <SongRow
          song={item}
          onPress={() => playAudio(item, songs)}
          action={{ icon: 'remove-circle-outline', label: `Remove ${item.name} from ${name}`, onPress: () => removeSongFromPlaylist(id, item.id) }}
        />
      )}
      onPlay={() => playQueue(songs, 0)}
      onShuffle={() => playQueue(songs, 0, { shuffle: true })}
      actions={
        <IconButton
          icon="trash-outline"
          label="Delete playlist"
          variant="glass"
          onPress={() =>
            openSheet({
              type: 'confirm',
              title: `Delete ${name}?`,
              message: 'The playlist is removed from this device. The songs stay in your other playlists and favorites.',
              action: 'Delete',
              onConfirm: async () => {
                goBack();
                await deletePlaylist(id);
              },
            })
          }
        />
      }
      empty={
        <EmptyState
          icon="musical-notes-outline"
          title="Nothing added yet"
          message="Find a song, open its options and choose Add to playlist."
          action={<PillButton label="Find songs" icon="search" variant="accent" onPress={() => setTab('search')} />}
        />
      }
    />
  );
}

const ARTIST_TABS = ['Songs', 'Albums'] as const;
const SORTS = ['popularity', 'latest', 'alphabetical'] as const;
const SORT_LABEL = { popularity: 'Popular', latest: 'Latest', alphabetical: 'A to Z' };

function ArtistDetail({ id }: { id: string }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { playQueue, playAudio } = usePlayer();
  const { openDetail } = useUI();
  const { isFollowing, toggleFollow } = useFollowedArtists();
  const [tab, setTab] = useState<(typeof ARTIST_TABS)[number]>('Songs');
  const [sortBy, setSortBy] = useState<(typeof SORTS)[number]>('popularity');
  const [showBio, setShowBio] = useState(false);

  const { data: response, isError, refetch } = useArtistDetails(id);
  const sortOrder = sortBy === 'alphabetical' ? 'asc' : 'desc';
  const songQuery = useArtistSongsInfinite(id, sortBy, sortOrder, tab === 'Songs');
  const albumQuery = useArtistAlbumsInfinite(id, sortBy, sortOrder, tab === 'Albums');
  const songs = useMemo<Song[]>(() => uniqueSongs(songQuery.data?.pages.flatMap((page) => page.items) ?? []), [songQuery.data]);
  const albums = useMemo<AlbumResult[]>(() => albumQuery.data?.pages.flatMap((page) => page.items) ?? [], [albumQuery.data]);

  const artist = response?.data;
  if (!artist) return <DetailStatus isError={isError} onRetry={refetch} />;

  const following = isFollowing(artist.id);
  const bio = artist.bio?.[0]?.text ? decodeHtmlEntities(artist.bio[0].text) : '';
  const query = tab === 'Songs' ? songQuery : albumQuery;
  const cardSize = (width - spacing.xl * 2 - spacing.lg) / 2;

  const shared = {
    title: decodeHtmlEntities(artist.name),
    subtitle: [artist.isVerified && 'Verified artist', artist.followerCount > 0 && `${formatCount(artist.followerCount)} followers`].filter(Boolean).join(' · '),
    uri: getImageUrl(artist.image),
    round: true,
    icon: 'person' as const,
    actions: (
      <PillButton
        label={following ? 'Following' : 'Follow'}
        onPress={() => toggleFollow({ id: artist.id, name: artist.name, role: '', image: artist.image, type: 'artist', url: artist.url })}
      />
    ),
    onEndReached: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
    },
    footer: <Loading visible={query.isLoading || query.isFetchingNextPage} />,
    header: (
      <View style={styles.artistHeader}>
        {!!bio && (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={showBio ? 'Shows less' : 'Shows the full biography'}
            onPress={() => setShowBio(!showBio)}
            style={[styles.bio, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }]}
          >
            <Text style={[styles.bioText, { color: theme.text.secondary }]} numberOfLines={showBio ? undefined : 3}>
              {bio}
            </Text>
          </Pressable>
        )}
        <View style={styles.filterRow}>
          <ChipRow options={ARTIST_TABS} value={tab} onChange={setTab} style={styles.filterChips} />
          <PillButton label={SORT_LABEL[sortBy]} icon="swap-vertical" style={styles.sort} onPress={() => setSortBy(SORTS[(SORTS.indexOf(sortBy) + 1) % SORTS.length])} />
        </View>
      </View>
    ),
    empty: query.isLoading ? undefined : <EmptyState icon="musical-notes-outline" title={`No ${tab.toLowerCase()} found`} message="Try a different sort, or check again later." />,
  };

  if (tab === 'Albums') {
    return (
      <CollectionScreen
        {...shared}
        listKey="albums"
        numColumns={2}
        data={albums}
        keyExtractor={(album, index) => `${album.id}-${index}`}
        renderItem={({ item }) => (
          <MediaCard title={decodeHtmlEntities(item.name)} subtitle={item.year ? String(item.year) : undefined} uri={getImageUrl(item.image)} size={cardSize} icon="albums" onPress={() => openDetail({ type: 'album', id: item.id })} />
        )}
      />
    );
  }

  return (
    <CollectionScreen
      {...shared}
      listKey="songs"
      data={songs}
      keyExtractor={(song, index) => `${song.id}-${index}`}
      renderItem={({ item }) => <SongRow song={item} onPress={() => playAudio(item, songs)} />}
      onPlay={() => playQueue(songs, 0)}
    />
  );
}

export function DetailScreen({ detail }: { detail: Detail }) {
  switch (detail.type) {
    case 'album':
      return <AlbumDetail id={detail.id} />;
    case 'artist':
      return <ArtistDetail id={detail.id} />;
    case 'playlist':
      return <PlaylistDetail url={detail.url} />;
    case 'localPlaylist':
      return <LocalPlaylistDetail id={detail.id} />;
  }
}

const styles = StyleSheet.create({
  back: { marginLeft: spacing.lg, marginBottom: spacing.lg },
  loading: { paddingVertical: spacing.xl },
  artistHeader: { alignSelf: 'stretch', marginTop: spacing.xl, gap: spacing.lg },
  bio: { marginHorizontal: spacing.xl, padding: spacing.lg, borderRadius: borderRadius.lg, borderWidth: StyleSheet.hairlineWidth },
  bioText: { fontSize: 14, lineHeight: 21 },
  filterRow: { flexDirection: 'row', alignItems: 'center' },
  filterChips: { flexGrow: 1, flexShrink: 1 },
  sort: { marginRight: spacing.xl, paddingHorizontal: spacing.lg, minHeight: fontSize.sm + 27 },
});
