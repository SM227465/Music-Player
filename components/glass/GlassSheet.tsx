import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { BlurTargetContext, GlassSurface } from './GlassSurface';
import { IconButton } from './Controls';

interface GlassSheetProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  action?: ReactNode;
  /** Fills most of the screen, for long lists. */
  tall?: boolean;
  children: ReactNode;
}

export function GlassSheet({ visible, title, subtitle, onClose, action, tall, children }: GlassSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable
          accessibilityLabel="Close"
          accessibilityRole="button"
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.background.overlay }]}
          onPress={onClose}
        />
        {/* A modal is its own Android window, so it cannot blur the app behind it. */}
        <BlurTargetContext.Provider value={null}>
          <GlassSurface radius={borderRadius.xxl} intensity={90} style={[styles.sheet, tall && styles.tall]}>
            <View style={[styles.handle, { backgroundColor: theme.glass.track }]} />
            {title && (
              <View style={styles.header}>
                <View style={styles.heading}>
                  <Text accessibilityRole="header" style={[styles.title, { color: theme.text.primary }]} numberOfLines={1}>
                    {title}
                  </Text>
                  {!!subtitle && (
                    <Text style={[styles.subtitle, { color: theme.text.secondary }]} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  )}
                </View>
                {action}
                <IconButton icon="close" label="Close" onPress={onClose} size={36} iconSize={20} variant="glass" />
              </View>
            )}
            <View style={[tall && styles.fill, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>{children}</View>
          </GlassSurface>
        </BlurTargetContext.Provider>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  tall: { height: '82%' },
  fill: { flex: 1 },
  handle: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, marginTop: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.xl, paddingBottom: spacing.md },
  heading: { flex: 1, gap: 2 },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.heavy, letterSpacing: -0.3 },
  subtitle: { fontSize: fontSize.sm },
});
