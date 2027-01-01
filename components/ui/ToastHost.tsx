import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { GlassSurface } from '../glass/GlassSurface';

export default function ToastHost({ bottom }: { bottom: number }) {
  const theme = useTheme();
  const { toastMessage } = useUI();
  if (!toastMessage) return null;

  return (
    <Animated.View key={toastMessage.id} entering={FadeInDown} exiting={FadeOutDown} style={[styles.container, { bottom }]} pointerEvents="none">
      <GlassSurface radius={borderRadius.lg}>
        <Text accessibilityLiveRegion="polite" style={[styles.text, { color: theme.text.primary }]}>
          {toastMessage.message}
        </Text>
      </GlassSurface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', zIndex: 30 },
  text: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, textAlign: 'center' },
});
