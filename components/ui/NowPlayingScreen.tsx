import Slider from '@react-native-community/slider';
import { BlurTargetView } from 'expo-blur';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { borderRadius, fontSize, fontWeight, iconSize, spacing, useTheme } from '@/constants/theme';
import { usePlaybackProgress, usePlayer } from '@/contexts/PlayerContext';
import { useUI } from '@/contexts/UIContext';
import { useFavorites } from '@/hooks/useStorage';
import { Song } from '@/types/searchSong';
import { formatDuration, getArtistNames, getImageUrl, songTitle } from '@/utils/media';
import { decodeHtmlEntities } from '@/utils/htmlDecode';
import { Artwork } from '../glass/Artwork';
import { ArtworkBackdrop } from '../glass/ArtworkBackdrop';
import { IconButton } from '../glass/Controls';
import { BlurTarget, BlurTargetContext, GlassSurface } from '../glass/GlassSurface';
import { CurrentLyric } from './CurrentLyric';
import PlayButton from './PlayButton';

function SeekBar() {
  const theme = useTheme();
  const { seekTo } = usePlayer();
  const { position, duration } = usePlaybackProgress();
  const [dragging, setDragging] = useState<number | null>(null);
  const shown = dragging ?? Math.min(position, duration);

  return (
    <View>
      <Slider
        style={styles.slider}
        accessibilityLabel="Seek"
        value={shown}
        minimumValue={0}
        maximumValue={Math.max(duration, 1)}
        onSlidingStart={setDragging}
        onValueChange={(value) => setDragging((current) => (current === null ? null : value))}
        onSlidingComplete={async (value) => {
          await seekTo(value);
          setDragging(null);
        }}
        minimumTrackTintColor={theme.accent.primary}
        maximumTrackTintColor={theme.glass.track}
        thumbTintColor={theme.accent.primary}
      />
      <View style={styles.times}>
        <Text style={[styles.time, { color: theme.text.secondary }]}>{formatDuration(shown)}</Text>
        <Text style={[styles.time, { color: theme.text.secondary }]}>{formatDuration(duration)}</Text>
      </View>
    </View>
  );
}

function PlayerContent({ song, isOpen }: { song: Song; isOpen: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { setPlayerOpen, openSheet, openDetail } = useUI();
  const { isFavorite, toggleFavorite } = useFavorites();
  const player = usePlayer();
  const [showVolume, setShowVolume] = useState(false);
  const [artArea, setArtArea] = useState(Infinity);

  const liked = isFavorite(song.id);
  const artSize = Math.min(width - spacing.xxl * 2, height * 0.4, 440, artArea - spacing.lg);
  const artist = song.artists?.primary?.[0];
  const repeatLabel = { off: 'Repeat off', all: 'Repeat all', one: 'Repeat one' }[player.repeatMode];

  return (
    <View style={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm }]}>
      <View style={styles.header}>
        <IconButton icon="chevron-down" label="Close player" onPress={() => setPlayerOpen(false)} variant="glass" />
        <View style={styles.headerText}>
          <Text style={[styles.eyebrow, { color: theme.text.secondary }]}>Playing from</Text>
          <Text style={[styles.album, { color: theme.text.primary }]} numberOfLines={1}>
            {decodeHtmlEntities(song.album?.name || 'Melodify')}
          </Text>
        </View>
        <IconButton icon="ellipsis-horizontal" label="More options" onPress={() => openSheet({ type: 'options', song })} variant="glass" />
      </View>

      <View style={styles.artArea} onLayout={(event) => setArtArea(event.nativeEvent.layout.height)}>
        <View style={[styles.artShadow, { borderRadius: borderRadius.xxl, backgroundColor: theme.background.tertiary, shadowColor: theme.shadow.color }]}>
          <Artwork uri={getImageUrl(song.image)} size={artSize} radius={borderRadius.xxl} />
        </View>
      </View>

      <CurrentLyric songId={song.id} isVisible={isOpen} />

      <GlassSurface radius={borderRadius.xxl} style={styles.panel}>
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text style={[styles.title, { color: theme.text.primary }]} numberOfLines={1}>
              {songTitle(song)}
            </Text>
            <Text
              style={[styles.artist, { color: theme.text.secondary }]}
              numberOfLines={1}
              accessibilityRole={artist ? 'link' : undefined}
              onPress={artist ? () => openDetail({ type: 'artist', id: artist.id }) : undefined}
            >
              {getArtistNames(song)}
            </Text>
          </View>
          <IconButton
            icon={liked ? 'heart' : 'heart-outline'}
            label={liked ? 'Remove from favorites' : 'Add to favorites'}
            onPress={() => toggleFavorite(song)}
            iconSize={26}
            active={liked}
          />
        </View>

        <SeekBar />

        <View style={styles.controls}>
          <IconButton icon="shuffle" label="Shuffle" active={player.isShuffled} onPress={player.toggleShuffle} variant={player.isShuffled ? 'glass' : 'plain'} />
          <IconButton icon="play-skip-back" label="Previous song" onPress={player.playPrevious} iconSize={iconSize.lg} size={52} />
          <PlayButton size={72} />
          <IconButton icon="play-skip-forward" label="Next song" onPress={player.playNext} disabled={!player.hasNext} iconSize={iconSize.lg} size={52} />
          <View>
            <IconButton icon="repeat" label={repeatLabel} active={player.repeatMode !== 'off'} onPress={player.cycleRepeat} variant={player.repeatMode === 'off' ? 'plain' : 'glass'} />
            {player.repeatMode === 'one' && (
              <View style={[styles.repeatOne, { backgroundColor: theme.accent.fill }]} pointerEvents="none">
                <Text style={[styles.repeatOneText, { color: theme.accent.onFill }]}>1</Text>
              </View>
            )}
          </View>
        </View>

        {showVolume && (
          <View style={styles.volume}>
            <IconButton icon="volume-low" label="Mute" onPress={() => player.setVolume(0)} iconSize={20} color={theme.text.secondary} />
            <Slider
              style={styles.volumeSlider}
              accessibilityLabel="Volume"
              value={player.volume}
              minimumValue={0}
              maximumValue={1}
              onValueChange={player.setVolume}
              minimumTrackTintColor={theme.accent.primary}
              maximumTrackTintColor={theme.glass.track}
              thumbTintColor={theme.accent.primary}
            />
          </View>
        )}
      </GlassSurface>

      <View style={styles.footer}>
        <IconButton icon="list" label="Queue" onPress={() => openSheet({ type: 'queue' })} variant="glass" size={48} />
        <IconButton icon="mic-outline" label="Lyrics" onPress={() => openSheet({ type: 'lyrics', song })} variant="glass" size={48} />
        <IconButton icon="volume-medium" label="Volume" active={showVolume} onPress={() => setShowVolume(!showVolume)} variant="glass" size={48} />
        <IconButton icon="add" label="Add to playlist" onPress={() => openSheet({ type: 'addToPlaylist', song })} variant="glass" size={48} />
      </View>
    </View>
  );
}

/** Full-screen player. Swipe down to close. */
export default function NowPlayingScreen() {
  const { height } = useWindowDimensions();
  const { currentTrack } = usePlayer();
  const { isPlayerOpen, setPlayerOpen } = useUI();
  const blurTarget = useRef<BlurTarget>(null);
  const isOpen = isPlayerOpen && !!currentTrack;
  const y = useSharedValue(height);

  useEffect(() => {
    y.set(isOpen ? withSpring(0, { damping: 26, stiffness: 220, overshootClamping: true }) : withTiming(height, { duration: 240 }));
  }, [height, isOpen, y]);

  const pan = usePanGesture({
    activeOffsetY: 16,
    failOffsetX: [-24, 24],
    onUpdate: (event) => {
      y.set(Math.max(0, event.translationY));
    },
    onDeactivate: (event) => {
      if (event.translationY > 140 || event.velocityY > 900) scheduleOnRN(setPlayerOpen, false);
      else y.set(withSpring(0, { damping: 26, stiffness: 220 }));
    },
  });

  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
    display: y.get() >= height ? 'none' : 'flex',
  }));

  if (!currentTrack) return null;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.screen, slide]} accessibilityViewIsModal={isOpen} pointerEvents={isOpen ? 'auto' : 'none'}>
        <BlurTargetView ref={blurTarget} style={StyleSheet.absoluteFill}>
          <ArtworkBackdrop uri={getImageUrl(currentTrack.image)} />
        </BlurTargetView>
        <BlurTargetContext.Provider value={blurTarget}>
          <PlayerContent song={currentTrack} isOpen={isOpen} />
        </BlurTargetContext.Provider>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screen: { zIndex: 10 },
  content: { flex: 1, paddingHorizontal: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, alignItems: 'center' },
  eyebrow: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  album: { fontSize: 14, fontWeight: fontWeight.bold },
  artArea: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 120 },
  artShadow: { shadowOffset: { width: 0, height: 18 }, shadowOpacity: 0.45, shadowRadius: 32, elevation: 18 },
  panel: { padding: spacing.xl, paddingTop: spacing.lg, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titleText: { flex: 1, gap: 3 },
  title: { fontSize: 23, fontWeight: fontWeight.heavy, letterSpacing: -0.5 },
  artist: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  slider: { height: 36, marginHorizontal: -4 },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs },
  repeatOne: { position: 'absolute', top: 3, right: 3, width: 15, height: 15, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  repeatOneText: { fontSize: 10, fontWeight: fontWeight.heavy },
  volume: { flexDirection: 'row', alignItems: 'center' },
  volumeSlider: { flex: 1, height: 36 },
  footer: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: spacing.lg },
});
