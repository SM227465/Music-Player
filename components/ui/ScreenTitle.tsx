import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, layout, spacing, useTheme } from '@/constants/theme';
import { useChromeInsets } from '@/hooks/useChromeInsets';

export function ScreenTitle({ title, action }: { title: string; action?: ReactNode }) {
  const theme = useTheme();
  const { top } = useChromeInsets();
  return (
    <View style={[styles.row, { paddingTop: top + spacing.lg }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text.primary }]} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: layout.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  title: { flex: 1, fontSize: fontSize.xxxl, fontWeight: fontWeight.heavy, letterSpacing: -1 },
});
