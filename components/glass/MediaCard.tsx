import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { Artwork } from './Artwork';

interface MediaCardProps {
  title: string;
  subtitle?: string;
  uri?: string;
  onPress: () => void;
  size?: number;
  round?: boolean;
  icon?: 'musical-notes' | 'person' | 'list' | 'albums';
}

/** Artwork tile for horizontal shelves and grids. Round for artists. */
export function MediaCard({ title, subtitle, uri, onPress, size = 148, round, icon }: MediaCardProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [{ width: size }, pressed && styles.pressed]}
    >
      <Artwork uri={uri} size={size} radius={round ? size / 2 : borderRadius.lg} icon={icon ?? (round ? 'person' : 'musical-notes')} />
      <Text style={[styles.title, { color: theme.text.primary }, round && styles.centered]} numberOfLines={round ? 1 : 2}>
        {title}
      </Text>
      {!!subtitle && (
        <Text style={[styles.subtitle, { color: theme.text.secondary }, round && styles.centered]} numberOfLines={1}>
          {subtitle}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  title: { fontSize: 14, lineHeight: 18, fontWeight: fontWeight.semibold, marginTop: spacing.sm },
  subtitle: { fontSize: fontSize.xs, marginTop: 2 },
  centered: { textAlign: 'center' },
});
