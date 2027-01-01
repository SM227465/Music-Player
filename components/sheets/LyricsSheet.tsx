import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { useLyrics } from '@/hooks/useApiQueries';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { EmptyState } from '../glass/Controls';

export function LyricsSheet({ songId }: { songId: string }) {
  const theme = useTheme();
  const { data, isLoading } = useLyrics(songId);

  if (isLoading) return <ActivityIndicator size="large" color={theme.accent.primary} style={styles.loading} />;

  const lyrics = data?.data?.lyrics;
  if (!lyrics) return <EmptyState icon="mic-off-outline" title="No lyrics yet" message="Lyrics aren't available for this song." />;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.lyrics, { color: theme.text.primary }]}>{decodeHtmlEntities(lyrics.replace(/<br\s*\/?>/gi, '\n'))}</Text>
      {!!data?.data?.copyright && (
        <Text style={[styles.copyright, { color: theme.text.tertiary }]}>{decodeHtmlEntities(data.data.copyright.replace(/<[^>]+>/g, ' '))}</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: spacing.xxxxl },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxxl },
  lyrics: { fontSize: fontSize.xl, lineHeight: 34, fontWeight: fontWeight.bold },
  copyright: { fontSize: fontSize.xs, marginTop: spacing.xxl },
});
