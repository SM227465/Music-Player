import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { Song } from '@/types/searchSong';
import { formatDuration, getArtistNames, getImageUrl, songTitle } from '@/utils/media';
import NowPlayingIndicator from '../ui/NowPlayingIndicator';
import { Artwork } from './Artwork';
import { IconButton, IconName } from './Controls';

interface SongRowProps {
  song: Song;
  onPress: () => void;
  /** Track number shown instead of artwork, for albums. */
  number?: number;
  subtitle?: string;
  isActive?: boolean;
  action?: { icon: IconName; label: string; onPress: () => void };
}

export const SongRow = memo(function SongRow({ song, onPress, number, subtitle, isActive, action }: SongRowProps) {
  const theme = useTheme();
  const { currentTrack, isPlaying } = usePlayer();
  const { openSheet } = useUI();
  const active = isActive ?? currentTrack?.id === song.id;
  const title = songTitle(song);
  const artist = subtitle ?? getArtistNames(song);

  return (
    <View style={[styles.row, { backgroundColor: active ? theme.glass.fillStrong : 'transparent' }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${title} by ${artist}`}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        onLongPress={() => openSheet({ type: 'options', song })}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        {number === undefined ? (
          <Artwork uri={getImageUrl(song.image, '150x150')} size={50} />
        ) : (
          <Text style={[styles.number, { color: theme.text.tertiary }]}>{number}</Text>
        )}
        <View style={styles.text}>
          <Text style={[styles.title, { color: active ? theme.accent.primary : theme.text.primary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]} numberOfLines={1}>
            {artist}
          </Text>
        </View>
        {active ? (
          <NowPlayingIndicator isPlaying={isPlaying} />
        ) : (
          <Text style={[styles.duration, { color: theme.text.tertiary }]}>{formatDuration(song.duration)}</Text>
        )}
      </Pressable>
      {action ? (
        <IconButton icon={action.icon} label={action.label} onPress={action.onPress} iconSize={20} color={theme.text.secondary} />
      ) : (
        <IconButton
          icon="ellipsis-vertical"
          label={`More options for ${title}`}
          onPress={() => openSheet({ type: 'options', song })}
          iconSize={18}
          color={theme.text.secondary}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    paddingLeft: spacing.sm,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  number: { width: 26, textAlign: 'center', fontSize: fontSize.base, fontVariant: ['tabular-nums'] },
  text: { flex: 1, gap: 3 },
  title: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  subtitle: { fontSize: fontSize.sm },
  duration: { fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
});
