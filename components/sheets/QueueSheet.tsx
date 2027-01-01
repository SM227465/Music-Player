import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { isAutoplaySong } from '@/hooks/useAudioPlayerBackground';
import { AutoplaySwitch } from '../ui/AutoplaySwitch';
import { EmptyState } from '../glass/Controls';
import { SongRow } from '../glass/SongRow';

const ROW_HEIGHT = 66;
const DIVIDER_HEIGHT = 48;

export function QueueSheet() {
  const theme = useTheme();
  const { queue, currentIndex, playSongAtIndex, removeFromQueue } = usePlayer();

  // Everything from here on was added by autoplay rather than by the listener.
  const autoplayStart = queue.findIndex((song, index) => index > currentIndex && isAutoplaySong(song));
  const hasDivider = autoplayStart >= 0;
  const heightOf = (index: number) => ROW_HEIGHT + (index === autoplayStart ? DIVIDER_HEIGHT : 0);

  return (
    <>
      <View style={[styles.autoplay, { borderBottomColor: theme.glass.border }]}>
        <View style={styles.text}>
          <Text style={[styles.label, { color: theme.text.primary }]}>Autoplay</Text>
          <Text style={[styles.detail, { color: theme.text.secondary }]}>Plays similar songs when your queue ends</Text>
        </View>
        <AutoplaySwitch />
      </View>
      <FlatList
        data={queue}
        extraData={autoplayStart}
        keyExtractor={(song, index) => `${song.id}-${index}`}
        initialScrollIndex={currentIndex > 2 && currentIndex < queue.length ? currentIndex - 1 : undefined}
        getItemLayout={(_, index) => ({
          length: heightOf(index),
          offset: ROW_HEIGHT * index + (hasDivider && index > autoplayStart ? DIVIDER_HEIGHT : 0),
          index,
        })}
        renderItem={({ item, index }) => (
          <>
            {index === autoplayStart && (
              <Text accessibilityRole="header" style={[styles.divider, { color: theme.text.secondary }]}>
                Added by autoplay
              </Text>
            )}
            <SongRow
              song={item}
              isActive={index === currentIndex}
              onPress={() => playSongAtIndex(index)}
              action={{ icon: 'remove-circle-outline', label: `Remove ${item.name} from queue`, onPress: () => removeFromQueue(index) }}
            />
          </>
        )}
        ListEmptyComponent={<EmptyState icon="list" title="Queue is empty" message="Play a song, then add more from its options menu." />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  autoplay: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: 2 },
  label: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  detail: { fontSize: fontSize.sm },
  divider: { height: DIVIDER_HEIGHT, lineHeight: DIVIDER_HEIGHT, paddingHorizontal: spacing.xl, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
