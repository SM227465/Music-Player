import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { borderRadius, fontSize, fontWeight, iconSize, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { useGlobalSearch, useSearchAlbumsInfinite, useSearchArtistsInfinite, useSearchSongsInfinite } from '@/hooks/useApiQueries';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useRecentSearches } from '@/hooks/useRecentSearches';
import { useFollowedArtists } from '@/hooks/useStorage';
import { AlbumResult } from '@/types/albumSearch';
import { ArtistResult } from '@/types/artistSearch';
import { Song } from '@/types/searchSong';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { getImageUrl } from '@/utils/media';
import { Artwork } from '../glass/Artwork';
import { ChipRow, EmptyState, IconButton, PillButton, SectionHeader } from '../glass/Controls';
import { SongRow } from '../glass/SongRow';
import { ScreenTitle } from '../ui/ScreenTitle';
import { SongListSkeleton } from '../ui/Skeleton';

const FILTERS = ['All', 'Songs', 'Albums', 'Artists', 'Playlists'] as const;
type Filter = (typeof FILTERS)[number];

const MIN_QUERY = 3;
const SUGGESTIONS = ['Bollywood', 'Romantic', 'Workout', 'Indie', 'Punjabi', 'Chill', 'Party', 'Devotional'];

interface ResultRowProps {
  title: string;
  subtitle: string;
  uri?: string;
  round?: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}

function ResultRow({ title, subtitle, uri, round, onPress, children }: ResultRowProps) {
  const theme = useTheme();
  return (
    <View style={styles.resultRow}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} onPress={onPress} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
        <Artwork uri={uri} size={54} radius={round ? 27 : borderRadius.sm} icon={round ? 'person' : 'albums'} />
        <View style={styles.resultText}>
          <Text style={[styles.resultTitle, { color: theme.text.primary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.resultSubtitle, { color: theme.text.secondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </Pressable>
      {children ?? <Ionicons name="chevron-forward" size={18} color={theme.text.tertiary} />}
    </View>
  );
}

function AlbumRow({ album }: { album: AlbumResult }) {
  const { openDetail } = useUI();
  const artists = album.artists?.primary?.map((artist) => artist.name).join(', ');
  return (
    <ResultRow
      title={decodeHtmlEntities(album.name)}
      subtitle={decodeHtmlEntities(['Album', artists, album.year].filter(Boolean).join(' · '))}
      uri={getImageUrl(album.image, '150x150')}
      onPress={() => openDetail({ type: 'album', id: album.id })}
    />
  );
}

function ArtistRow({ artist }: { artist: ArtistResult }) {
  const { openDetail } = useUI();
  const { isFollowing, toggleFollow } = useFollowedArtists();
  const following = isFollowing(artist.id);
  return (
    <ResultRow round title={decodeHtmlEntities(artist.name)} subtitle="Artist" uri={getImageUrl(artist.image, '150x150')} onPress={() => openDetail({ type: 'artist', id: artist.id })}>
      <PillButton label={following ? 'Following' : 'Follow'} onPress={() => toggleFollow(artist)} />
    </ResultRow>
  );
}

export default function SearchScreen() {
  const theme = useTheme();
  const { contentBottom } = useChromeInsets();
  const { playAudio } = usePlayer();
  const { openDetail } = useUI();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } = useRecentSearches(8);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);

  const songs = useSearchSongsInfinite(filter === 'All' || filter === 'Songs' ? query : '');
  const albums = useSearchAlbumsInfinite(filter === 'All' || filter === 'Albums' ? query : '');
  const artists = useSearchArtistsInfinite(filter === 'All' || filter === 'Artists' ? query : '');
  const everything = useGlobalSearch(query, filter === 'All' || filter === 'Playlists');

  const songList = useMemo(() => songs.data?.pages.flatMap((page) => page.data?.results ?? []) ?? [], [songs.data]);
  const albumList = useMemo(() => albums.data?.pages.flatMap((page) => page.data?.results ?? []) ?? [], [albums.data]);
  const artistList = useMemo(() => artists.data?.pages.flatMap((page) => page.data?.results ?? []) ?? [], [artists.data]);
  const playlistList = everything.data?.data?.playlists?.results ?? [];

  const remember = () => {
    if (query.length >= MIN_QUERY) addRecentSearch(query);
  };
  const play = (song: Song, context?: Song[]) => {
    remember();
    playAudio(song, context);
  };

  const playlistRow = (playlist: (typeof playlistList)[number]) => (
    <ResultRow
      key={playlist.id}
      title={decodeHtmlEntities(playlist.title)}
      subtitle="Playlist"
      uri={getImageUrl(playlist.image, '150x150')}
      onPress={() => playlist.url && openDetail({ type: 'playlist', url: playlist.url })}
    />
  );

  const active = { All: songs, Songs: songs, Albums: albums, Artists: artists, Playlists: everything }[filter];
  const hasQuery = query.length >= MIN_QUERY;
  const isEmpty = {
    All: !songList.length && !albumList.length && !artistList.length && !playlistList.length,
    Songs: !songList.length,
    Albums: !albumList.length,
    Artists: !artistList.length,
    Playlists: !playlistList.length,
  }[filter];

  const listProps = {
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: 'on-drag' as const,
    showsVerticalScrollIndicator: false,
    contentContainerStyle: { paddingBottom: contentBottom },
    onScrollBeginDrag: remember,
    onEndReachedThreshold: 0.6,
  };
  const footer = (loading: boolean) => (loading ? <ActivityIndicator color={theme.accent.primary} style={styles.footer} /> : undefined);

  const renderResults = () => {
    if (active.isLoading) return <SongListSkeleton />;
    if (active.isError) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Search didn't work"
          message="Check your connection and try again."
          action={<PillButton label="Try again" icon="refresh" variant="accent" onPress={() => active.refetch()} />}
        />
      );
    }
    if (isEmpty) return <EmptyState icon="search" title={`Nothing found for "${query}"`} message="Check the spelling, or try fewer words." />;

    switch (filter) {
      case 'Songs':
        return (
          <FlatList
            {...listProps}
            data={songList}
            keyExtractor={(song, index) => `${song.id}-${index}`}
            renderItem={({ item }) => <SongRow song={item} onPress={() => play(item, songList)} />}
            onEndReached={() => songs.hasNextPage && !songs.isFetchingNextPage && songs.fetchNextPage()}
            ListFooterComponent={footer(songs.isFetchingNextPage)}
          />
        );
      case 'Albums':
        return (
          <FlatList
            {...listProps}
            data={albumList}
            keyExtractor={(album, index) => `${album.id}-${index}`}
            renderItem={({ item }) => <AlbumRow album={item} />}
            onEndReached={() => albums.hasNextPage && !albums.isFetchingNextPage && albums.fetchNextPage()}
            ListFooterComponent={footer(albums.isFetchingNextPage)}
          />
        );
      case 'Artists':
        return (
          <FlatList
            {...listProps}
            data={artistList}
            keyExtractor={(artist, index) => `${artist.id}-${index}`}
            renderItem={({ item }) => <ArtistRow artist={item} />}
            onEndReached={() => artists.hasNextPage && !artists.isFetchingNextPage && artists.fetchNextPage()}
            ListFooterComponent={footer(artists.isFetchingNextPage)}
          />
        );
      case 'Playlists':
        return (
          <ScrollView {...listProps}>
            {playlistList.map(playlistRow)}
          </ScrollView>
        );
      default:
        return (
          <ScrollView {...listProps}>
            {songList.length > 0 && <SectionHeader title="Songs" />}
            {songList.slice(0, 5).map((song) => (
              <SongRow key={song.id} song={song} onPress={() => play(song, songList)} />
            ))}
            {artistList.length > 0 && <View style={styles.group}><SectionHeader title="Artists" /></View>}
            {artistList.slice(0, 3).map((artist) => <ArtistRow key={artist.id} artist={artist} />)}
            {albumList.length > 0 && <View style={styles.group}><SectionHeader title="Albums" /></View>}
            {albumList.slice(0, 4).map((album) => <AlbumRow key={album.id} album={album} />)}
            {playlistList.length > 0 && <View style={styles.group}><SectionHeader title="Playlists" /></View>}
            {playlistList.slice(0, 4).map(playlistRow)}
          </ScrollView>
        );
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenTitle title="Search" />
      <View style={[styles.field, { backgroundColor: theme.glass.fillStrong, borderColor: theme.glass.border }]}>
        <Ionicons name="search" size={iconSize.sm} color={theme.text.secondary} />
        <TextInput
          style={[styles.input, { color: theme.text.primary }]}
          value={text}
          onChangeText={setText}
          onSubmitEditing={remember}
          placeholder="Songs, artists, albums"
          accessibilityLabel="Search songs, artists and albums"
          placeholderTextColor={theme.text.tertiary}
          returnKeyType="search"
          autoCorrect={false}
        />
        {text.length > 0 && <IconButton icon="close-circle" label="Clear search" onPress={() => setText('')} size={36} iconSize={20} color={theme.text.secondary} />}
      </View>

      {hasQuery ? (
        <>
          <ChipRow options={FILTERS} value={filter} onChange={setFilter} style={styles.chips} />
          <View style={styles.screen}>{renderResults()}</View>
        </>
      ) : (
        <ScrollView {...listProps} onScrollBeginDrag={undefined}>
          {recentSearches.length > 0 && (
            <View style={styles.recent}>
              <SectionHeader title="Recent" action={<PillButton label="Clear" onPress={() => clearRecentSearches()} />} />
              {recentSearches.map((search) => (
                <View key={search} style={styles.recentRow}>
                  <Pressable accessibilityRole="button" style={styles.recentMain} onPress={() => setText(search)}>
                    <Ionicons name="time-outline" size={iconSize.sm} color={theme.text.secondary} />
                    <Text style={[styles.recentText, { color: theme.text.primary }]} numberOfLines={1}>
                      {search}
                    </Text>
                  </Pressable>
                  <IconButton icon="close" label={`Remove ${search} from recent searches`} onPress={() => removeRecentSearch(search)} iconSize={18} color={theme.text.secondary} />
                </View>
              ))}
            </View>
          )}
          <SectionHeader title="Start with a mood" />
          <View style={styles.suggestions}>
            {SUGGESTIONS.map((suggestion) => (
              <PillButton key={suggestion} label={suggestion} onPress={() => setText(suggestion)} />
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  field: {
    height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginHorizontal: spacing.xl, marginBottom: spacing.lg,
    paddingLeft: spacing.lg, paddingRight: spacing.sm, borderRadius: borderRadius.full, borderWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, height: '100%', fontSize: 16, paddingVertical: 0, outlineWidth: 0, outlineColor: 'transparent' },
  chips: { marginBottom: spacing.lg },
  group: { marginTop: spacing.xxl },
  resultRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.md },
  result: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  resultText: { flex: 1, gap: 3 },
  resultTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  resultSubtitle: { fontSize: fontSize.sm },
  footer: { paddingVertical: spacing.xl },
  recent: { marginBottom: spacing.xxl },
  recentRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.xl, paddingRight: spacing.md },
  recentMain: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  recentText: { flex: 1, fontSize: fontSize.base },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.xl },
});
