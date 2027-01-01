import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { tapFeedback } from '@/utils/haptics';

interface PlayButtonProps {
  size: number;
  variant?: 'accent' | 'plain';
}

export default function PlayButton({ size, variant = 'accent' }: PlayButtonProps) {
  const theme = useTheme();
  const { isPlaying, isLoading, togglePlayPause } = usePlayer();
  const color = variant === 'accent' ? theme.accent.onFill : theme.text.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
      accessibilityState={{ busy: isLoading }}
      onPress={() => {
        tapFeedback();
        togglePlayPause();
      }}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'accent' && { backgroundColor: theme.accent.fill },
        pressed && styles.pressed,
      ]}
    >
      {isLoading ? (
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
