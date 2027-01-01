import React, { ComponentRef, memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlaybackProgress, usePlayer } from '@/contexts/PlayerContext';
import { useLyrics } from '@/hooks/useApiQueries';
import { LyricLine } from '@/services/lyrics.service';
import { EmptyState, PillButton } from '../glass/Controls';

/** Highlights a line slightly early, since the position only updates twice a second. */
const LEAD_SECONDS = 0.3;
const INSTRUMENTAL_GAP_SECONDS = 6;
const RESUME_SCROLL_MS = 4000;

interface LineProps {
  text: string;
  index: number;
  state: 'past' | 'current' | 'next';
  onPress: (index: number) => void;
  onMeasure: (index: number, y: number) => void;
}

const Line = memo(function Line({ text, index, state, onPress, onMeasure }: LineProps) {
  const theme = useTheme();
  const color = { past: theme.text.secondary, current: theme.accent.primary, next: theme.text.tertiary }[state];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text === '♪' ? 'Instrumental' : text}
      accessibilityHint="Plays from this line"
      accessibilityState={{ selected: state === 'current' }}
      onPress={() => onPress(index)}
      onLayout={(event) => onMeasure(index, event.nativeEvent.layout.y)}
      style={({ pressed }) => [styles.line, pressed && styles.pressed]}
    >
      <Text style={[styles.lyrics, { color }]}>{text}</Text>
    </Pressable>
  );
});

function SyncedLyrics({ lines }: { lines: LyricLine[] }) {
  const { seekTo } = usePlayer();
  const { position } = usePlaybackProgress();
  const reduceMotion = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<number[]>([]);
  const viewport = useRef(0);
  const touchedAt = useRef(0);

  // Blank lines mark the end of a phrase. Only long ones are worth showing.
  const rows = useMemo(
    () =>
      lines
        .filter((line, i) => line.text || (lines[i + 1]?.time ?? 0) - line.time > INSTRUMENTAL_GAP_SECONDS)
        .map((line) => ({ time: line.time, text: line.text || '♪' })),
    [lines]
  );
  const current = rows.findLastIndex((row) => row.time <= position + LEAD_SECONDS);

  useEffect(() => {
    if (current < 0 || Date.now() - touchedAt.current < RESUME_SCROLL_MS) return;
    const y = (offsets.current[current] ?? 0) - viewport.current * 0.35;
    scroll.current?.scrollTo({ y: Math.max(0, y), animated: !reduceMotion });
  }, [current, reduceMotion]);

  const seekToLine = useCallback(
    (index: number) => {
      touchedAt.current = 0;
      void seekTo(rows[index].time);
    },
    [rows, seekTo]
  );
  const measure = useCallback((index: number, y: number) => {
    offsets.current[index] = y;
  }, []);
  // Leaves the list alone for a moment while someone is reading ahead.
  const holdScroll = () => {
    touchedAt.current = Date.now();
  };

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onLayout={(event) => {
        viewport.current = event.nativeEvent.layout.height;
      }}
      onScrollBeginDrag={holdScroll}
      onScrollEndDrag={holdScroll}
    >
      {rows.map((row, index) => (
        <Line
          key={`${row.time}-${index}`}
          text={row.text}
          index={index}
          state={index === current ? 'current' : index < current ? 'past' : 'next'}
          onPress={seekToLine}
          onMeasure={measure}
        />
      ))}
    </ScrollView>
  );
}

export function LyricsSheet({ songId }: { songId: string }) {
  const theme = useTheme();
  const { data, isLoading, isError, refetch } = useLyrics(songId);

  if (isLoading) return <ActivityIndicator size="large" color={theme.accent.primary} style={styles.loading} />;
  if (isError) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title="Lyrics didn't load"
        message="Check your connection and try again."
        action={<PillButton label="Try again" icon="refresh" variant="accent" onPress={() => refetch()} />}
      />
    );
  }
  if (!data) return <EmptyState icon="mic-off-outline" title="No lyrics yet" message="Lyrics aren't available for this song." />;
  if (data.synced?.length) return <SyncedLyrics key={songId} lines={data.synced} />;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.lyrics, { color: theme.text.primary }]}>{data.lyrics}</Text>
      {!!data.copyright && <Text style={[styles.copyright, { color: theme.text.tertiary }]}>{data.copyright}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: spacing.xxxxl },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxxl * 2 },
  line: { paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  lyrics: { fontSize: fontSize.xl, lineHeight: 32, fontWeight: fontWeight.bold },
  copyright: { fontSize: fontSize.xs, marginTop: spacing.xxl },
});
