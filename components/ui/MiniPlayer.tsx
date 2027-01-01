import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { borderRadius, fontSize, fontWeight, layout, spacing, useTheme } from '@/constants/theme';
import { usePlaybackProgress, usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { getArtistNames, getImageUrl, songTitle } from '@/utils/media';
import { Artwork } from '../glass/Artwork';
import { IconButton } from '../glass/Controls';
import { GlassSurface } from '../glass/GlassSurface';
import PlayButton from './PlayButton';

const SWIPE = 60;

function ProgressLine() {
  const theme = useTheme();
  const { position, duration } = usePlaybackProgress();
  const percent = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  return (
    <View style={[styles.track, { backgroundColor: theme.glass.track }]}>
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: theme.accent.primary }]} />
    </View>
  );
}

/** Tap or swipe up to expand, swipe sideways to change track. */
export default function MiniPlayer() {
  const theme = useTheme();
  const { currentTrack, hasNext, playNext, playPrevious, stopAndClear } = usePlayer();
  const { isPlayerOpen, setPlayerOpen } = useUI();
  const x = useSharedValue(0);

  const handleSwipe = (dx: number, dy: number) => {
    if (dy < -SWIPE / 2 && Math.abs(dy) > Math.abs(dx)) setPlayerOpen(true);
    else if (dx < -SWIPE && hasNext) playNext();
    else if (dx > SWIPE) playPrevious();
  };

  const pan = usePanGesture({
    minDistance: 12,
    onUpdate: (event) => {
      x.set(event.translationX * 0.4);
    },
    onDeactivate: (event) => {
      x.set(withSpring(0, { damping: 18 }));
      scheduleOnRN(handleSwipe, event.translationX, event.translationY);
    },
  });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  if (!currentTrack) return null;
  const title = songTitle(currentTrack);

  return (
    <GlassSurface radius={borderRadius.xl} style={styles.container}>
      <View style={styles.row}>
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.info, slide]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open player. ${title} by ${getArtistNames(currentTrack)}`}
              onPress={() => setPlayerOpen(true)}
              style={styles.press}
            >
              <Artwork uri={getImageUrl(currentTrack.image, '150x150')} size={46} radius={borderRadius.md} />
              <View style={styles.text}>
                <Text style={[styles.title, { color: theme.text.primary }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[styles.artist, { color: theme.text.secondary }]} numberOfLines={1}>
                  {getArtistNames(currentTrack)}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        </GestureDetector>
        <PlayButton size={44} variant="plain" runsCountdown={!isPlayerOpen} />
        <IconButton icon="play-skip-forward" label="Next song" onPress={playNext} disabled={!hasNext} iconSize={20} size={40} />
        <IconButton icon="close" label="Stop and close player" onPress={stopAndClear} iconSize={20} size={40} color={theme.text.secondary} />
      </View>
      <ProgressLine />
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: { height: layout.miniPlayer },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.sm, paddingRight: spacing.xs },
  info: { flex: 1 },
  press: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: fontWeight.bold },
  artist: { fontSize: fontSize.xs },
  track: { position: 'absolute', left: spacing.xl, right: spacing.xl, bottom: 1, height: 2, borderRadius: 1, overflow: 'hidden' },
  fill: { height: '100%' },
});
