import React, { ReactNode, useEffect } from 'react';
import { DimensionValue, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { borderRadius, spacing, useTheme } from '@/constants/theme';

function Pulse({ children }: { children: ReactNode }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
    return () => cancelAnimation(opacity);
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View style={style} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {children}
    </Animated.View>
  );
}

function Block({ width, height, radius = borderRadius.xs }: { width: DimensionValue; height: number; radius?: number }) {
  const theme = useTheme();
  return <View style={{ width, height, borderRadius: radius, backgroundColor: theme.glass.fillStrong }} />;
}

export function SongListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Pulse>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <Block width={50} height={50} radius={borderRadius.sm} />
          <View style={styles.lines}>
            <Block width="62%" height={14} />
            <Block width="38%" height={11} />
          </View>
        </View>
      ))}
    </Pulse>
  );
}

export function ShelvesSkeleton() {
  return (
    <Pulse>
      {[0, 1, 2].map((shelf) => (
        <View key={shelf} style={styles.shelf}>
          <Block width={150} height={20} />
          <View style={styles.cards}>
            {[0, 1, 2].map((card) => (
              <View key={card} style={styles.card}>
                <Block width={148} height={148} radius={borderRadius.lg} />
                <Block width={110} height={13} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </Pulse>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  lines: { flex: 1, gap: spacing.sm },
  shelf: { paddingHorizontal: spacing.xl, marginBottom: spacing.xxxl, gap: spacing.md, overflow: 'hidden' },
  cards: { flexDirection: 'row', gap: spacing.md },
  card: { gap: spacing.sm },
});
