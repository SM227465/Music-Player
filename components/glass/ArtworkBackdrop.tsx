import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/constants/theme';

/** Blurred artwork that fills the screen, or Melodify's violet glow when nothing is playing. */
export function ArtworkBackdrop({ uri }: { uri?: string }) {
  const theme = useTheme();
  const { start, middle, end } = theme.gradient;

  return (
    <View style={[StyleSheet.absoluteFill, styles.clip, { backgroundColor: theme.background.primary }]}>
      <LinearGradient
        colors={[start, middle, end]}
        locations={[0, 0.45, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {uri && (
        <>
          <Image source={{ uri }} style={styles.art} contentFit="cover" blurRadius={50} transition={600} />
          <LinearGradient colors={theme.scrim} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  // Oversized so the blur never shows a soft edge at the screen border.
  art: { position: 'absolute', top: '-12%', left: '-12%', width: '124%', height: '124%' },
});
