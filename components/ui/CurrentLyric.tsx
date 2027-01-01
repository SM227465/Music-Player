import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlaybackProgress, usePlayer } from '@/contexts/PlayerContext';
import { useLyrics } from '@/hooks/useApiQueries';
import { INSTRUMENTAL, splitWords, SungLine, sungLines } from '@/utils/lyrics';

const LONG_LINE = 56;
const RIGHT_TO_LEFT = /[\u0590-\u08FF]/;
/** Beyond this the song was moved, so the fill jumps with it. Less is corrected on the way to the line's end. */
const MAX_DRIFT_SECONDS = 0.3;

interface WordProps {
  text: string;
  /** The part of the line this word covers, from 0 to 1. */
  from: number;
  to: number;
  progress: SharedValue<number>;
  rightToLeft: boolean;
  isLong: boolean;
}

/** A gray word with a colored copy on top, uncovered as `progress` passes through it. */
function Word({ text, from, to, progress, rightToLeft, isLong }: WordProps) {
  const theme = useTheme();
  const hiddenSide = rightToLeft ? 100 : -100;
  const hidden = useDerivedValue(() => hiddenSide * (1 - Math.min(1, Math.max(0, (progress.get() - from) / (to - from)))));
  // The cover slides one way and its text the other, so the text stays still while it is revealed.
  const cover = useAnimatedStyle(() => ({ transform: [{ translateX: `${hidden.get()}%` }] }));
  const counter = useAnimatedStyle(() => ({ transform: [{ translateX: `${-hidden.get()}%` }] }));
  const style = [styles.word, isLong && styles.longWord];

  return (
    <View>
      <Text style={[style, { color: theme.text.tertiary }]}>{text}</Text>
      <Animated.View style={[StyleSheet.absoluteFill, styles.cover, cover]} aria-hidden>
        <Animated.Text style={[StyleSheet.absoluteFill, style, { color: theme.accent.primary }, counter]}>{text}</Animated.Text>
      </Animated.View>
    </View>
  );
}

function Line({ line, position, isPlaying }: { line: SungLine; position: number; isPlaying: boolean }) {
  const progress = useSharedValue(0);
  const run = useRef<{ startedAt: number; position: number } | null>(null);
  const { time, end, text } = line;

  useEffect(() => {
    const now = Date.now() / 1000;
    const expected = run.current ? run.current.position + now - run.current.startedAt : -1;
    // Reanimated would otherwise time the new animation from when the old one began.
    cancelAnimation(progress);
    if (!isPlaying || Math.abs(expected - position) > MAX_DRIFT_SECONDS) {
      progress.set(Math.min(1, Math.max(0, (position - time) / (end - time))));
    }
    run.current = isPlaying ? { startedAt: now, position } : null;
    if (isPlaying) progress.set(withTiming(1, { duration: Math.max(0, end - position) * 1000, easing: Easing.linear }));
  }, [end, isPlaying, position, progress, time]);

  const words = useMemo(() => splitWords(text), [text]);
  const rightToLeft = RIGHT_TO_LEFT.test(text);

  return (
    <View
      accessible
      accessibilityLabel={text === INSTRUMENTAL ? 'Instrumental' : text}
      style={[styles.line, rightToLeft && styles.rightToLeft]}
    >
      {words.map((word, i) => (
        <Word key={i} {...word} progress={progress} rightToLeft={rightToLeft} isLong={text.length > LONG_LINE} />
      ))}
    </View>
  );
}

function FollowSong({ lines }: { lines: SungLine[] }) {
  const { isPlaying } = usePlayer();
  const { position } = usePlaybackProgress();
  const [early, setEarly] = useState({ position: -1, index: -1 });

  const reached = lines.findLastIndex((line) => line.time <= position);
  const index = early.position === position ? early.index : reached;
  const nextTime = lines[reached + 1]?.time ?? Infinity;

  // The position only updates twice a second, so a timer starts each line on time.
  useEffect(() => {
    if (!isPlaying || nextTime - position > 1) return;
    const timer = setTimeout(() => setEarly({ position, index: reached + 1 }), (nextTime - position) * 1000);
    return () => clearTimeout(timer);
  }, [isPlaying, nextTime, position, reached]);

  const line = lines[index] ?? { time: 0, end: lines[0].time, text: INSTRUMENTAL };
  return <Line key={line.time} line={line} position={Math.max(position, line.time)} isPlaying={isPlaying} />;
}

/** The line being sung, colored in as the singer goes. Takes no space when a song has no timed lyrics. */
export function CurrentLyric({ songId, isVisible }: { songId: string; isVisible: boolean }) {
  const { data, isPending } = useLyrics(songId, isVisible);
  const lines = useMemo(() => sungLines(data?.synced ?? []), [data]);

  if (!isPending && lines.length === 0) return null;
  return <View style={styles.area}>{isVisible && lines.length > 0 && <FollowSong key={songId} lines={lines} />}</View>;
}

const styles = StyleSheet.create({
  // A fixed height, so the artwork stays put as lines change.
  area: { height: 54, marginBottom: spacing.lg, justifyContent: 'center', overflow: 'hidden' },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  rightToLeft: { flexDirection: 'row-reverse' },
  cover: { overflow: 'hidden' },
  word: { fontSize: 18, lineHeight: 27, fontWeight: fontWeight.bold, paddingHorizontal: 2.5 },
  longWord: { fontSize: 15, lineHeight: 22 },
});
