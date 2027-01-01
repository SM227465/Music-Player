import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { borderRadius, fontWeight, layout, spacing, useTheme } from '@/constants/theme';
import { Tab, useUI } from '@/contexts/UIContext';
import { tapFeedback } from '@/utils/haptics';
import { IconName } from '../glass/Controls';
import { GlassSurface } from '../glass/GlassSurface';

const TABS: { key: Tab; label: string; icon: IconName; activeIcon: IconName }[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'search', label: 'Search', icon: 'search-outline', activeIcon: 'search' },
  { key: 'library', label: 'Library', icon: 'library-outline', activeIcon: 'library' },
  { key: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

const INSET = 5;

/** Floating glass tab bar. A lens slides under the active tab. */
export default function NavigationBar() {
  const theme = useTheme();
  const { tab: activeTab, setTab } = useUI();
  const [width, setWidth] = useState(0);
  const index = TABS.findIndex((tab) => tab.key === activeTab);
  const position = useSharedValue(index);
  const tabWidth = Math.max(0, (width - INSET * 2) / TABS.length);

  useEffect(() => {
    position.set(withSpring(index, { damping: 20, stiffness: 220 }));
  }, [index, position]);

  const lens = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * tabWidth }] }));

  return (
    <GlassSurface radius={borderRadius.full} style={styles.bar}>
      <View style={styles.row} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Animated.View style={[styles.lens, { width: tabWidth, backgroundColor: theme.glass.fillStrong, borderColor: theme.glass.border }, lens]} />
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          const color = active ? theme.accent.primary : theme.text.secondary;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              style={styles.tab}
              onPress={() => {
                tapFeedback();
                setTab(tab.key);
              }}
            >
              <Ionicons name={active ? tab.activeIcon : tab.icon} size={22} color={color} />
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  bar: { height: layout.navBar },
  row: { flex: 1, flexDirection: 'row', padding: INSET },
  lens: { position: 'absolute', top: INSET, bottom: INSET, left: INSET, borderRadius: borderRadius.full, borderWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, marginHorizontal: spacing.xs / 2 },
  label: { fontSize: 11, fontWeight: fontWeight.semibold },
});
