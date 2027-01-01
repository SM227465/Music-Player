import { Ionicons } from '@expo/vector-icons';
import React, { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { borderRadius, fontSize, fontWeight, iconSize, layout, spacing, useTheme } from '@/constants/theme';
import { tapFeedback } from '@/utils/haptics';

export type IconName = ComponentProps<typeof Ionicons>['name'];

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  variant?: 'plain' | 'glass' | 'accent';
  color?: string;
  active?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon, label, onPress, size = layout.touch, iconSize: glyph = iconSize.md, variant = 'plain', color, active, disabled, style,
}: IconButtonProps) {
  const theme = useTheme();
  const background = { plain: 'transparent', glass: theme.glass.fillStrong, accent: theme.accent.primary }[variant];
  const foreground = color ?? (variant === 'accent' ? theme.text.inverse : active ? theme.accent.primary : theme.text.primary);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      hitSlop={Math.max(0, (layout.touch - size) / 2)}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.center,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons name={icon} size={glyph} color={foreground} />
    </Pressable>
  );
}

interface PillButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'accent' | 'glass' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PillButton({ label, onPress, icon, variant = 'glass', disabled, style }: PillButtonProps) {
  const theme = useTheme();
  const filled = variant === 'accent';
  const foreground = filled ? theme.text.inverse : variant === 'danger' ? theme.accent.error : theme.text.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: filled ? theme.accent.primary : theme.glass.fillStrong,
          borderColor: filled ? 'transparent' : theme.glass.border,
        },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={iconSize.sm} color={foreground} />}
      <Text style={[styles.pillText, { color: foreground }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

interface ChipRowProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function ChipRow<T extends string>({ options, value, onChange, style }: ChipRowProps<T>) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.chipScroll, style]}
      contentContainerStyle={styles.chipRow}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              tapFeedback();
              onChange(option);
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: selected ? theme.text.primary : theme.glass.fill,
                borderColor: selected ? 'transparent' : theme.glass.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.chipText, { color: selected ? theme.background.primary : theme.text.primary }]}>{option}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text.primary }]} numberOfLines={1}>
        {title}
      </Text>
      {action}
    </View>
  );
}

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.center, styles.emptyIcon, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }]}>
        <Ionicons name={icon} size={iconSize.xl} color={theme.accent.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>{title}</Text>
      <Text style={[styles.emptyText, { color: theme.text.secondary }]}>{message}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  pill: {
    minHeight: layout.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillText: { fontSize: fontSize.base, fontWeight: fontWeight.bold },
  chipScroll: { flexGrow: 0 },
  chipRow: { gap: spacing.sm, paddingHorizontal: spacing.xl },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitle: { flex: 1, fontSize: fontSize.xl, fontWeight: fontWeight.heavy, letterSpacing: -0.4 },
  empty: { alignItems: 'center', paddingHorizontal: spacing.xxxl, paddingVertical: spacing.xxxxl, gap: spacing.sm },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, borderWidth: StyleSheet.hairlineWidth, marginBottom: spacing.sm },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, textAlign: 'center' },
  emptyText: { fontSize: fontSize.base, lineHeight: 21, textAlign: 'center', marginBottom: spacing.md },
});
