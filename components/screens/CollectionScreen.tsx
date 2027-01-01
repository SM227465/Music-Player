import React, { ReactElement, ReactNode } from 'react';
import { FlatListProps, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { borderRadius, fontSize, fontWeight, layout, spacing, useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { Artwork } from '../glass/Artwork';
import { IconButton, PillButton } from '../glass/Controls';

interface CollectionScreenProps<T> {
  title: string;
  subtitle?: string;
  uri?: string;
  round?: boolean;
  icon?: 'musical-notes' | 'person' | 'list' | 'albums';
  data: T[];
  renderItem: NonNullable<FlatListProps<T>['renderItem']>;
  keyExtractor: (item: T, index: number) => string;
  onPlay?: () => void;
  onShuffle?: () => void;
  actions?: ReactNode;
  /** Extra content between the play buttons and the list. */
  header?: ReactNode;
  empty?: ReactElement<object>;
  footer?: ReactElement<object>;
  onEndReached?: () => void;
  numColumns?: number;
  listKey?: string;
}

/** Shared layout for albums, playlists and artists: big artwork that collapses into a title bar. */
export function CollectionScreen<T>({
  title, subtitle, uri, round, icon, data, renderItem, keyExtractor, onPlay, onShuffle, actions, header, empty, footer, onEndReached, numColumns = 1, listKey,
}: CollectionScreenProps<T>) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { top, contentBottom } = useChromeInsets();
  const { goBack } = useUI();
  const scroll = useSharedValue(0);
  const artSize = Math.min(width * 0.56, 260);

  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const artStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [0, artSize], [1, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(scroll.get(), [-120, 0, artSize], [1.2, 1, 0.8], Extrapolation.CLAMP) }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [artSize * 0.75, artSize + 30], [0, 1], Extrapolation.CLAMP),
  }));

  const hasItems = data.length > 0;

  return (
    <View style={styles.screen}>
      <Animated.FlatList
        key={listKey}
        data={data}
        renderItem={renderItem as never}
        keyExtractor={keyExtractor}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.columns : undefined}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + layout.touch + spacing.md, paddingBottom: contentBottom }}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.6}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        ListHeaderComponent={
          <View style={styles.header}>
            <Animated.View style={[styles.art, { backgroundColor: theme.background.tertiary, shadowColor: theme.shadow.color, borderRadius: round ? artSize / 2 : borderRadius.xl }, artStyle]}>
              <Artwork uri={uri} size={artSize} radius={round ? artSize / 2 : borderRadius.xl} icon={icon} />
            </Animated.View>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text.primary }]} numberOfLines={3}>
              {title}
            </Text>
            {!!subtitle && <Text style={[styles.subtitle, { color: theme.text.secondary }]}>{subtitle}</Text>}
            <View style={styles.actions}>
              {onPlay && <PillButton label="Play" icon="play" variant="accent" onPress={onPlay} disabled={!hasItems} style={styles.action} />}
              {onShuffle && <PillButton label="Shuffle" icon="shuffle" onPress={onShuffle} disabled={!hasItems} style={styles.action} />}
              {actions}
            </View>
            {header}
          </View>
        }
      />

      <View style={[styles.bar, { paddingTop: top, height: top + layout.touch + spacing.sm }]} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, styles.barFill, { backgroundColor: theme.glass.solid, borderBottomColor: theme.glass.border }, barStyle]} />
        <IconButton icon="chevron-back" label="Go back" onPress={goBack} variant="glass" size={40} />
        <Animated.Text style={[styles.barTitle, { color: theme.text.primary }, barStyle]} numberOfLines={1}>
          {title}
        </Animated.Text>
        <View style={styles.barSpacer} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: 'center', paddingBottom: spacing.lg },
  art: { shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.4, shadowRadius: 28, elevation: 14, marginBottom: spacing.xl },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.heavy, letterSpacing: -0.6, textAlign: 'center', paddingHorizontal: spacing.xxl },
  subtitle: { fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: spacing.xs, paddingHorizontal: spacing.xxl },
  actions: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, marginTop: spacing.xl },
  action: { flex: 1, maxWidth: 200 },
  columns: { gap: spacing.lg, paddingHorizontal: spacing.xl, marginBottom: spacing.xl },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  barFill: { borderBottomWidth: StyleSheet.hairlineWidth },
  barTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: fontWeight.bold },
  barSpacer: { width: 40 },
});
