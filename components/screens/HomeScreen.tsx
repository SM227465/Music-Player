import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useHomeData } from '@/hooks/useJioSaavnQueries';
import { useFollowedArtists, useHistory } from '@/hooks/useStorage';
import { songService } from '@/services/song.service';
import { queryClient } from '@/utils/queryClient';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { getImageUrl, songTitle } from '@/utils/media';
import { Artwork } from '../glass/Artwork';
import { ChipRow, EmptyState, PillButton, SectionHeader } from '../glass/Controls';
import { MediaCard } from '../glass/MediaCard';
import { ScreenTitle } from '../ui/ScreenTitle';
import { ShelvesSkeleton } from '../ui/Skeleton';

interface FeedItem {
  id: string;
  type: string;
  title?: string;
  name?: string;
  subtitle?: string;
  followers?: string;
  url: string;
  image: string;
}

interface FeedModule {
  key: string;
  title: string;
  items: FeedItem[];
}

const FILTERS = ['All', 'Songs', 'Albums', 'Playlists'] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_TYPE: Record<Exclude<Filter, 'All'>, string> = { Songs: 'song', Albums: 'album', Playlists: 'playlist' };

const PLAYABLE = new Set(['song', 'album', 'playlist', 'artist']);
const HIDDEN_MODULES = ['trendingpodcasts', 'radio', 'singapore', 'whatshot'];
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

const isHidden = (module: FeedModule) =>
  HIDDEN_MODULES.some((hidden) => normalize(module.key).includes(hidden) || normalize(module.title).includes(hidden));

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function HomeScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { contentBottom } = useChromeInsets();
  const { playAudio } = usePlayer();
  const { openDetail, toast } = useUI();
  const { allModules, isLoading, isError, refetch } = useHomeData();
  const { history } = useHistory(6);
  const { followedArtists } = useFollowedArtists();
  const [filter, setFilter] = useState<Filter>('All');
  const [refreshing, setRefreshing] = useState(false);

  const shelves = useMemo(() => {
    const matches = (item: FeedItem) => PLAYABLE.has(item.type) && (filter === 'All' || item.type === FILTER_TYPE[filter]);
    return (allModules as FeedModule[])
      .filter((module) => !isHidden(module))
      .map((module) => ({ ...module, items: (module.items ?? []).filter(matches).slice(0, 20) }))
      .filter((module) => module.items.length > 0);
  }, [allModules, filter]);

  const openItem = useCallback(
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

  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const pickWidth = (width - spacing.xl * 2 - spacing.sm) / 2;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: contentBottom }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.accent.primary} colors={[theme.accent.secondary]} />}
    >
      <ScreenTitle title={greeting()} />
      <ChipRow options={FILTERS} value={filter} onChange={setFilter} style={styles.chips} />

      {filter === 'All' && history.length > 0 && (
        <View style={styles.picks}>
          {history.map(({ song }) => (
            <Pressable
              key={song.id}
              accessibilityRole="button"
              accessibilityLabel={`Play ${songTitle(song)}`}
              onPress={() => playAudio(song)}
              style={({ pressed }) => [
                styles.pick,
                { width: pickWidth, backgroundColor: theme.glass.fill, borderColor: theme.glass.border },
                pressed && styles.pressed,
              ]}
            >
              <Artwork uri={getImageUrl(song.image, '150x150')} size={54} radius={0} />
              <Text style={[styles.pickText, { color: theme.text.primary }]} numberOfLines={2}>
                {songTitle(song)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {isLoading && <ShelvesSkeleton />}

      {isError && !isLoading && (
        <EmptyState
          icon="cloud-offline-outline"
          title="Home didn't load"
          message="Check your connection and try again. Your library still works offline."
          action={<PillButton label="Try again" icon="refresh" variant="accent" onPress={refresh} />}
        />
      )}

      {shelves.map((module) => (
        <View key={module.key} style={styles.shelf}>
          <SectionHeader title={decodeHtmlEntities(module.title)} />
          <FlatList
            horizontal
            data={module.items}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cards}
            initialNumToRender={4}
            renderItem={({ item }) => (
              <MediaCard
                title={decodeHtmlEntities(item.title || item.name || '')}
                subtitle={decodeHtmlEntities(item.subtitle || item.followers || '') || undefined}
                uri={getImageUrl(item.image)}
                round={item.type === 'artist'}
                onPress={() => openItem(item)}
              />
            )}
          />
        </View>
      ))}

      {filter === 'All' && followedArtists.length > 0 && (
        <View style={styles.shelf}>
          <SectionHeader title="Artists you follow" />
          <FlatList
            horizontal
            data={followedArtists}
            keyExtractor={(artist) => artist.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cards}
            renderItem={({ item }) => (
              <MediaCard round size={116} title={decodeHtmlEntities(item.name)} uri={getImageUrl(item.image)} onPress={() => openDetail({ type: 'artist', id: item.id })} />
            )}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { marginBottom: spacing.xl },
  picks: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.xl, marginBottom: spacing.xxxl },
  pick: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: borderRadius.md, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', paddingRight: spacing.sm },
  pickText: { flex: 1, fontSize: fontSize.sm, lineHeight: 17, fontWeight: fontWeight.semibold },
  pressed: { opacity: 0.7 },
  shelf: { marginBottom: spacing.xxxl },
  cards: { gap: spacing.md, paddingHorizontal: spacing.xl },
});
