import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { borderRadius, useTheme } from '@/constants/theme';

interface ArtworkProps {
  uri?: string;
  size: number;
  radius?: number;
  icon?: 'musical-notes' | 'person' | 'list' | 'heart' | 'albums';
}

/** Cover image with a tinted placeholder behind it. */
export function Artwork({ uri, size, radius = borderRadius.sm, icon = 'musical-notes' }: ArtworkProps) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: radius, backgroundColor: theme.glass.fillStrong }]}>
      <Ionicons name={icon} size={size * 0.38} color={theme.accent.primary} />
      {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={uri} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderCurve: 'continuous' },
});
