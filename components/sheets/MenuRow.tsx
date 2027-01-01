import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, iconSize, spacing, useTheme } from '@/constants/theme';
import { tapFeedback } from '@/utils/haptics';
import { IconName } from '../glass/Controls';

interface MenuRowProps {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  selected?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

export function MenuRow({ icon, label, detail, onPress, selected, danger, disabled }: MenuRowProps) {
  const theme = useTheme();
  const color = danger ? theme.accent.error : selected ? theme.accent.primary : theme.text.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.glass.fill }, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={iconSize.md} color={color} />
      <View style={styles.text}>
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {label}
        </Text>
        {!!detail && <Text style={[styles.detail, { color: theme.text.secondary }]}>{detail}</Text>}
      </View>
      {selected && <Ionicons name="checkmark-circle" size={iconSize.md} color={theme.accent.primary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  disabled: { opacity: 0.4 },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 16, fontWeight: fontWeight.medium },
  // Keeps right-to-left names such as Urdu beside their label.
  detail: { fontSize: fontSize.sm, textAlign: 'left' },
});
