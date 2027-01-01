import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/constants/theme';

const BARS = [
  { rest: 0.35, duration: 420 },
  { rest: 0.6, duration: 340 },
  { rest: 0.45, duration: 480 },
];

function Bar({ rest, duration, isPlaying }: { rest: number; duration: number; isPlaying: boolean }) {
  const theme = useTheme();
  const scale = useSharedValue(rest);

  useEffect(() => {
    scale.set(isPlaying ? withRepeat(withTiming(1, { duration }), -1, true) : withTiming(rest));
    return () => cancelAnimation(scale);
  }, [duration, isPlaying, rest, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: scale.get() }] }));
  return <Animated.View style={[styles.bar, { backgroundColor: theme.accent.primary }, style]} />;
}

export default function NowPlayingIndicator({ isPlaying }: { isPlaying: boolean }) {
  return (
    <View style={styles.container}>
      {BARS.map((bar) => (
        <Bar key={bar.duration} {...bar} isPlaying={isPlaying} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, width: 20, height: 16 },
  bar: { width: 3, height: 16, borderRadius: 2 },
});
