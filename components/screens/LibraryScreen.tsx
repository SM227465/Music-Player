import { Ionicons } from '@expo/vector-icons';
import React, { ReactElement, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useDownloads, useFavorites, useHistory, usePlaylists } from '@/hooks/useStorage';
import { Song } from '@/types/searchSong';
import { formatTotalDuration, getImageUrl } from '@/utils/media';
import { Artwork } from '../glass/Artwork';
import { ChipRow, EmptyState, IconButton, PillButton } from '../glass/Controls';
import { SongRow } from '../glass/SongRow';
import { ScreenTitle } from '../ui/ScreenTitle';
import { SongListSkeleton } from '../ui/Skeleton';

const TABS = ['Favorites', 'Playlists', 'History', 'Downloads'] as const;
type LibraryTab = (typeof TABS)[number];

interface SongCollectionProps {
  songs: Song[];
  loading: boolean;
  refresh: () => Promise<void>;
  summary: string;
  empty: ReactElement;
  action?: ReactElement;
  rowAction?: (song: Song) => { icon: 'trash-outline'; label: string; onPress: () => void };
}

function SongCollection({ songs, loading, refresh, summary, empty, action, rowAction }: SongCollectionProps) {
  const theme = useTheme();
  const { contentBottom } = useChromeInsets();
  const { playQueue, playAudio } = usePlayer();
  if (loading) return <SongListSkeleton />;

  return (
    <FlatList
      data={songs}
      keyExtractor={(song, index) => `${song.id}-${index}`}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: contentBottom }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={theme.accent.primary} colors={[theme.accent.secondary]} />}
      ListHeaderComponent={
        songs.length > 0 ? (
          <View style={[styles.summary, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }]}>
            <Text style={[styles.summaryText, { color: theme.text.secondary }]}>{summary}</Text>
            {action}
            <IconButton icon="shuffle" label="Shuffle all" variant="glass" onPress={() => playQueue(songs, 0, { shuffle: true })} />
            <IconButton icon="play" label="Play all" variant="accent" onPress={() => playQueue(songs, 0)} />
          </View>
        ) : undefined
      }
      ListEmptyComponent={empty}
      renderItem={({ item }) => <SongRow song={item} onPress={() => playAudio(item, songs)} action={rowAction?.(item)} />}
    />
  );
}

const describe = (songs: Song[]) => `${songs.length} ${songs.length === 1 ? 'song' : 'songs'} · ${formatTotalDuration(songs)}`;

export default function LibraryScreen() {
  const theme = useTheme();
  const { contentBottom } = useChromeInsets();
  const { openSheet, openDetail, setTab: goToTab } = useUI();
  const [tab, setTab] = useState<LibraryTab>('Favorites');
  const favorites = useFavorites();
  const playlists = usePlaylists();
  const history = useHistory(50);
  const downloads = useDownloads();

  const findMusic = <PillButton label="Find music" icon="search" variant="accent" onPress={() => goToTab('search')} />;

  const renderTab = () => {
    switch (tab) {
      case 'Favorites':
        return (
          <SongCollection
            key={tab}
            songs={favorites.favorites}
            loading={favorites.loading}
            refresh={favorites.refresh}
            summary={describe(favorites.favorites)}
            empty={<EmptyState icon="heart-outline" title="No favorites yet" message="Tap the heart on a song to keep it here." action={findMusic} />}
          />
        );
      case 'History': {
        const songs = history.history.map((item) => item.song);
        return (
          <SongCollection
            key={tab}
            songs={songs}
            loading={history.loading}
            refresh={history.refresh}
            summary={describe(songs)}
            action={
              <IconButton
                icon="trash-outline"
                label="Clear history"
                variant="glass"
                onPress={() => openSheet({ type: 'confirm', title: 'Clear history?', message: 'Your recently played songs will be removed from this device.', action: 'Clear', onConfirm: history.clearHistory })}
              />
            }
            empty={<EmptyState icon="time-outline" title="Nothing played yet" message="Songs you play will show up here." action={findMusic} />}
          />
        );
      }
      case 'Downloads':
        return (
          <SongCollection
            key={tab}
            songs={downloads.downloads}
            loading={downloads.loading}
            refresh={downloads.refresh}
            summary={`${downloads.downloads.length} saved · ${downloads.formatBytes(downloads.getTotalSize())}`}
            rowAction={(song) => ({
              icon: 'trash-outline',
              label: `Remove download of ${song.name}`,
              onPress: () => openSheet({ type: 'confirm', title: 'Remove download?', message: `"${song.name}" will no longer play offline.`, action: 'Remove', onConfirm: () => downloads.deleteSong(song.id) }),
            })}
            empty={<EmptyState icon="download-outline" title="No downloads yet" message="Open a song's options and choose Download to play it offline." action={findMusic} />}
          />
        );
      case 'Playlists':
        if (playlists.loading) return <SongListSkeleton />;
        return (
          <FlatList
            key={tab}
            data={playlists.playlists}
            keyExtractor={(playlist) => playlist.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.playlists, { paddingBottom: contentBottom }]}
            ListEmptyComponent={
              <EmptyState
                icon="list"
                title="No playlists yet"
                message="Group songs for any mood or moment."
                action={<PillButton label="New playlist" icon="add" variant="accent" onPress={() => openSheet({ type: 'createPlaylist' })} />}
              />
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => openDetail({ type: 'localPlaylist', id: item.id })}
                style={({ pressed }) => [styles.playlist, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }, pressed && styles.pressed]}
              >
                <Artwork uri={getImageUrl(item.songs[0]?.image, '150x150')} size={60} radius={borderRadius.md} icon="list" />
                <View style={styles.playlistText}>
                  <Text style={[styles.playlistName, { color: theme.text.primary }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.playlistCount, { color: theme.text.secondary }]} numberOfLines={1}>
                    {item.songs.length} {item.songs.length === 1 ? 'song' : 'songs'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.text.tertiary} />
              </Pressable>
            )}
          />
        );
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenTitle title="Library" action={<IconButton icon="add" label="New playlist" variant="glass" onPress={() => openSheet({ type: 'createPlaylist' })} />} />
      <ChipRow options={TABS} value={tab} onChange={setTab} style={styles.chips} />
      <View style={styles.screen}>{renderTab()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  chips: { marginBottom: spacing.lg },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.xl, marginBottom: spacing.md, padding: spacing.sm, paddingLeft: spacing.lg, borderRadius: borderRadius.xl, borderWidth: StyleSheet.hairlineWidth },
  summaryText: { flex: 1, fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  playlists: { gap: spacing.sm, paddingHorizontal: spacing.xl },
  playlist: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, paddingRight: spacing.lg, borderRadius: borderRadius.lg, borderWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.7 },
  playlistText: { flex: 1, gap: 3 },
  playlistName: { fontSize: 16, fontWeight: fontWeight.semibold },
  playlistCount: { fontSize: fontSize.sm },
});
