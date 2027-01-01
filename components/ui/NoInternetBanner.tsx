import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { GlassSurface } from '../glass/GlassSurface';

export default function NoInternetBanner({ isVisible, bottom }: { isVisible: boolean; bottom: number }) {
  const theme = useTheme();
  if (!isVisible) return null;

  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={[styles.container, { bottom }]} pointerEvents="none">
      <GlassSurface radius={borderRadius.full}>
        <View style={styles.content} accessibilityLiveRegion="polite">
          <Ionicons name="cloud-offline" size={18} color={theme.accent.warning} />
          <Text style={[styles.text, { color: theme.text.primary }]}>{"You're offline. Downloads still play."}</Text>
        </View>
      </GlassSurface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', alignSelf: 'center', zIndex: 20 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10, paddingHorizontal: spacing.lg },
  text: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
