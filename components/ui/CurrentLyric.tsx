import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlaybackProgress, usePlayer } from '@/contexts/PlayerContext';
import { useLyrics } from '@/hooks/useApiQueries';
import { INSTRUMENTAL, SungLine, sungLines, SungWord } from '@/utils/lyrics';

const LONG_LINE = 56;
const RIGHT_TO_LEFT = /[\u0590-\u08FF]/;
/** Beyond this the song was moved, so the fill jumps with it. Less is corrected on the way to the line's end. */
const MAX_DRIFT_SECONDS = 0.3;

const WORD_GAP = 2.5;

interface WordProps {
  word: SungWord;
  /** Where the song is, in seconds. */
  clock: SharedValue<number>;
  rightToLeft: boolean;
  isLong: boolean;
}

/** A gray word with a colored copy on top, uncovered while it is being sung. */
function Word({ word, clock, rightToLeft, isLong }: WordProps) {
  const theme = useTheme();
  const { text, from, to, startsWord, endsWord } = word;
  const hiddenSide = rightToLeft ? 100 : -100;
  const hidden = useDerivedValue(() => hiddenSide * (1 - Math.min(1, Math.max(0, (clock.get() - from) / Math.max(to - from, 0.01)))));
  // The cover slides one way and its text the other, so the text stays still while it is revealed.
  const cover = useAnimatedStyle(() => ({ transform: [{ translateX: `${hidden.get()}%` }] }));
  const counter = useAnimatedStyle(() => ({ transform: [{ translateX: `${-hidden.get()}%` }] }));
  const before = startsWord ? WORD_GAP : 0;
  const after = endsWord ? WORD_GAP : 0;
  const gaps = rightToLeft ? { paddingLeft: after, paddingRight: before } : { paddingLeft: before, paddingRight: after };
  const style = [styles.word, isLong && styles.longWord, gaps];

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
  const clock = useSharedValue(position);
  const run = useRef<{ startedAt: number; position: number } | null>(null);
  const { end, text, words } = line;

  useEffect(() => {
    const now = Date.now() / 1000;
    const expected = run.current ? run.current.position + now - run.current.startedAt : -1;
    // Reanimated would otherwise time the new animation from when the old one began.
    cancelAnimation(clock);
    if (!isPlaying || Math.abs(expected - position) > MAX_DRIFT_SECONDS) clock.set(position);
    run.current = isPlaying ? { startedAt: now, position } : null;
    if (isPlaying && position < end) clock.set(withTiming(end, { duration: (end - position) * 1000, easing: Easing.linear }));
  }, [clock, end, isPlaying, position]);

  const rightToLeft = RIGHT_TO_LEFT.test(text);

  return (
    <View
      accessible
      accessibilityLabel={text === INSTRUMENTAL ? 'Instrumental' : text}
      style={[styles.line, rightToLeft && styles.rightToLeft]}
    >
      {words.map((word, i) => (
        <Word key={i} word={word} clock={clock} rightToLeft={rightToLeft} isLong={text.length > LONG_LINE} />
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

  // Before the first line, it waits in gray.
  const line = lines[Math.max(index, 0)];
  return <Line key={line.time} line={line} position={index < 0 ? position : Math.max(position, line.time)} isPlaying={isPlaying} />;
}

/** The line being sung, colored in as the singer goes. Takes no space when a song has no timed lyrics. */
export function CurrentLyric({ songId, isVisible }: { songId: string; isVisible: boolean }) {
  const { data, isPending } = useLyrics(songId, isVisible);
  const lines = useMemo(() => {
    const synced = data?.synced ?? [];
    // The blank line stands for the intro.
    return synced.length > 0 ? sungLines([{ time: 0, text: '' }, ...synced]) : [];
  }, [data]);

  if (!isPending && lines.length === 0) return null;
  return <View style={styles.area}>{isVisible && lines.length > 0 && <FollowSong key={songId} lines={lines} />}</View>;
}

const styles = StyleSheet.create({
  // A fixed height, so the artwork stays put as lines change.
  area: { height: 54, marginBottom: spacing.lg, justifyContent: 'center', overflow: 'hidden' },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  rightToLeft: { flexDirection: 'row-reverse' },
  cover: { overflow: 'hidden' },
  word: { fontSize: 18, lineHeight: 27, fontWeight: fontWeight.bold },
  longWord: { fontSize: 15, lineHeight: 22 },
});
