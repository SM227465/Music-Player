import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { borderRadius, fontSize, fontWeight, iconSize, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { MIN_QUERY_LENGTH, useSearchAlbums, useSearchArtists, useSearchOverview, useSearchPlaylists, useSearchSongs } from '@/hooks/useApiQueries';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useTopSearches } from '@/hooks/useJioSaavnQueries';
import { useOpenItem } from '@/hooks/useOpenItem';
import { useRecentSearches } from '@/hooks/useRecentSearches';
import { useFollowedArtists } from '@/hooks/useStorage';
import { AlbumResult } from '@/types/albumSearch';
import { ArtistResult } from '@/types/artistSearch';
import { FeedItem } from '@/types/feed';
import { Song } from '@/types/searchSong';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { getImageUrl, uniqueSongs } from '@/utils/media';
import { correctSearch } from '@/utils/searchCorrection';
import { Artwork } from '../glass/Artwork';
import { ChipRow, EmptyState, IconButton, PillButton, SectionHeader } from '../glass/Controls';
import { SongRow } from '../glass/SongRow';
import { ScreenTitle } from '../ui/ScreenTitle';
import { SongListSkeleton } from '../ui/Skeleton';

const FILTERS = ['All', 'Songs', 'Albums', 'Artists', 'Playlists'] as const;
type Filter = (typeof FILTERS)[number];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const SUGGESTIONS = ['Bollywood', 'Romantic', 'Workout', 'Indie', 'Punjabi', 'Chill', 'Party', 'Devotional'];

interface ResultRowProps {
  title: string;
  subtitle: string;
  uri?: string;
  round?: boolean;
  icon?: 'musical-notes' | 'person' | 'albums';
  onPress: () => void;
  children?: React.ReactNode;
}

function ResultRow({ title, subtitle, uri, round, icon = round ? 'person' : 'albums', onPress, children }: ResultRowProps) {
  const theme = useTheme();
  return (
    <View style={styles.resultRow}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} onPress={onPress} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
        <Artwork uri={uri} size={54} radius={round ? 27 : borderRadius.sm} icon={icon} />
        <View style={styles.resultText}>
          <Text style={[styles.resultTitle, { color: theme.text.primary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.resultSubtitle, { color: theme.text.secondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </Pressable>
      {children || <Ionicons name="chevron-forward" size={18} color={theme.text.tertiary} />}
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

function TopResult({ item, onPress }: { item: FeedItem; onPress: () => void }) {
  const theme = useTheme();
  const isArtist = item.type === 'artist';
  return (
    <>
      <SectionHeader title="Top result" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Top result: ${item.title}, ${capitalize(item.type)}`}
        onPress={onPress}
        style={({ pressed }) => [styles.top, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }, pressed && styles.pressed]}
      >
        <Artwork uri={getImageUrl(item.image)} size={76} radius={isArtist ? 38 : borderRadius.md} icon={isArtist ? 'person' : 'musical-notes'} />
        <View style={styles.resultText}>
          <Text style={[styles.topTitle, { color: theme.text.primary }]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={[styles.resultSubtitle, { color: theme.text.secondary }]}>{capitalize(item.type)}</Text>
        </View>
        <Ionicons name={item.type === 'song' ? 'play-circle' : 'chevron-forward'} size={item.type === 'song' ? 40 : 20} color={item.type === 'song' ? theme.accent.primary : theme.text.tertiary} />
      </Pressable>
    </>
  );
}

export default function SearchScreen() {
  const theme = useTheme();
  const { contentBottom } = useChromeInsets();
  const { playAudio } = usePlayer();
  const openItem = useOpenItem();
  const topSearches = useTopSearches();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [exactQuery, setExactQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } = useRecentSearches(8);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);

  const typed = useSearchOverview(query);
  const correction = typed.data && exactQuery !== query ? correctSearch(query, typed.data.names) : null;
  const overview = useSearchOverview(correction ?? query);
  // Waits for the spelling check, so results don't change under someone's finger.
  const searched = typed.isLoading ? '' : (correction ?? query);

  const songs = useSearchSongs(filter === 'All' || filter === 'Songs' ? searched : '');
  const albums = useSearchAlbums(filter === 'All' || filter === 'Albums' ? searched : '');
  const artists = useSearchArtists(filter === 'All' || filter === 'Artists' ? searched : '');
  const playlists = useSearchPlaylists(filter === 'All' || filter === 'Playlists' ? searched : '');

  const top = overview.data?.top ?? null;
  const songList = useMemo(() => uniqueSongs(songs.data?.pages.flatMap((page) => page.items) ?? []), [songs.data]);
  const albumList = useMemo(() => albums.data?.pages.flatMap((page) => page.items) ?? [], [albums.data]);
  const artistList = useMemo(() => artists.data?.pages.flatMap((page) => page.items) ?? [], [artists.data]);
  const playlistList = useMemo(() => playlists.data?.pages.flatMap((page) => page.items) ?? [], [playlists.data]);

  const remember = () => {
    if (searched.length >= MIN_QUERY_LENGTH) addRecentSearch(searched);
  };
  const play = (song: Song, context?: Song[]) => {
    remember();
    playAudio(song, context);
  };

  const playlistRow = (playlist: FeedItem) => (
    <ResultRow
      key={playlist.id}
      title={playlist.title ?? ''}
      subtitle="Playlist"
      uri={getImageUrl(playlist.image, '150x150')}
      onPress={() => openItem(playlist)}
    />
  );

  const otherArtists = artistList.filter((artist) => artist.id !== top?.id);
  const active = { All: [songs, albums, artists, playlists], Songs: [songs], Albums: [albums], Artists: [artists], Playlists: [playlists] }[filter];
  const hasQuery = query.length >= MIN_QUERY_LENGTH;
  const isEmpty = {
    All: !top && !songList.length && !albumList.length && !artistList.length && !playlistList.length,
    Songs: !songList.length,
    Albums: !albumList.length,
    Artists: !artistList.length,
    Playlists: !playlistList.length,
  }[filter];
  // "All" waits for songs, which come first. The other groups fill in below them.
  const isLoading = typed.isLoading || active[0].isLoading || (isEmpty && active.some((group) => group.isLoading));
  const retry = () => active.filter((group) => group.isError).forEach((group) => group.refetch());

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
    if (isLoading) return <SongListSkeleton />;
    if (isEmpty && active.some((group) => group.isError)) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Search didn't work"
          message="Check your connection, or try again in a little while."
          action={<PillButton label="Try again" icon="refresh" variant="accent" onPress={retry} />}
        />
      );
    }
    if (isEmpty) return <EmptyState icon="search" title={`Nothing found for "${searched}"`} message="Check the spelling, or try fewer words." />;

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
          <FlatList
            {...listProps}
            data={playlistList}
            keyExtractor={(playlist, index) => `${playlist.id}-${index}`}
            renderItem={({ item }) => playlistRow(item)}
            onEndReached={() => playlists.hasNextPage && !playlists.isFetchingNextPage && playlists.fetchNextPage()}
            ListFooterComponent={footer(playlists.isFetchingNextPage)}
          />
        );
      default:
        return (
          <ScrollView {...listProps}>
            {top && (
              <View style={styles.topGroup}>
                <TopResult
                  item={top}
                  onPress={() => {
                    remember();
                    openItem(top);
                  }}
                />
              </View>
            )}
            {songList.length > 0 && <SectionHeader title="Songs" />}
            {songs.isError && songList.length === 0 && (
              <SectionHeader title="Songs didn't load" action={<PillButton label="Try again" icon="refresh" onPress={retry} />} />
            )}
            {songList.slice(0, 5).map((song) => (
              <SongRow key={song.id} song={song} onPress={() => play(song, songList)} />
            ))}
            {otherArtists.length > 0 && <View style={styles.group}><SectionHeader title="Artists" /></View>}
            {otherArtists.slice(0, 3).map((artist) => <ArtistRow key={artist.id} artist={artist} />)}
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
          {correction && (
            <View style={styles.correction}>
              <Text style={[styles.correctionText, { color: theme.text.secondary }]} numberOfLines={1}>
                Showing results for <Text style={[styles.corrected, { color: theme.text.primary }]}>{correction}</Text>
              </Text>
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setExactQuery(query)}>
                <Text style={[styles.correctionText, { color: theme.accent.primary }]} numberOfLines={1}>
                  Search instead for {query}
                </Text>
              </Pressable>
            </View>
          )}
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
          {topSearches.length > 0 && (
            <View style={styles.recent}>
              <SectionHeader title="Trending searches" />
              {topSearches.slice(0, 6).map((item) => (
                <ResultRow
                  key={item.id}
                  title={decodeHtmlEntities(item.title ?? '')}
                  subtitle={capitalize(item.type)}
                  uri={getImageUrl(item.image, '150x150')}
                  round={item.type === 'artist'}
                  icon={item.type === 'song' ? 'musical-notes' : undefined}
                  onPress={() => openItem(item)}
                >
                  {item.type === 'song' && <Ionicons name="play" size={18} color={theme.text.tertiary} />}
                </ResultRow>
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
  correction: { paddingHorizontal: spacing.xl, marginBottom: spacing.lg, gap: spacing.xs },
  correctionText: { fontSize: fontSize.base },
  corrected: { fontWeight: fontWeight.bold },
  topGroup: { marginBottom: spacing.xxl },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginHorizontal: spacing.xl, padding: spacing.md,
    borderRadius: borderRadius.lg, borderWidth: StyleSheet.hairlineWidth,
  },
  topTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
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
