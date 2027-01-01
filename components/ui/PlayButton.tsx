import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { fontWeight, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { tapFeedback } from '@/utils/haptics';

const COUNTDOWN_SECONDS = 3;

/** Mounted only while the "up next" countdown runs, so it always starts fresh. */
function Countdown({ size, color, onDone }: { size: number; color: string; onDone: () => void }) {
  const [seconds, setSeconds] = useState(COUNTDOWN_SECONDS);

  useEffect(() => {
    const timer = setTimeout(() => (seconds > 1 ? setSeconds(seconds - 1) : onDone()), 1000);
    return () => clearTimeout(timer);
  }, [onDone, seconds]);

  return <Text style={{ fontSize: size * 0.42, fontWeight: fontWeight.heavy, color }}>{seconds}</Text>;
}

interface PlayButtonProps {
  size: number;
  variant?: 'accent' | 'plain';
  /** Only one button may drive the countdown while both players are mounted. */
  runsCountdown: boolean;
}

/** Play/pause. After a single song it counts down to the next; tap to skip ahead, hold to cancel. */
export default function PlayButton({ size, variant = 'accent', runsCountdown }: PlayButtonProps) {
  const theme = useTheme();
  const { isPlaying, isLoading, showAutoPlayNext, togglePlayPause, playNext, cancelAutoPlayNext } = usePlayer();
  const color = variant === 'accent' ? theme.text.inverse : theme.text.primary;
  const counting = showAutoPlayNext && runsCountdown;

  const label = counting ? 'Play next song now. Hold to cancel.' : isPlaying ? 'Pause' : 'Play';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: isLoading }}
      onPress={() => {
        tapFeedback();
        if (counting) playNext();
        else togglePlayPause();
      }}
      onLongPress={counting ? cancelAutoPlayNext : undefined}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'accent' && { backgroundColor: theme.accent.primary },
        pressed && styles.pressed,
      ]}
    >
      {counting ? (
        <Countdown size={size} color={color} onDone={playNext} />
      ) : isLoading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={size * 0.46} color={color} style={!isPlaying && { marginLeft: size * 0.05 }} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.94 }] },
});
