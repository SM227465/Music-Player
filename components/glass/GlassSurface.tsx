import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import React, { ComponentRef, createContext, ReactNode, RefObject, useContext } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { borderRadius, useThemeContext } from '@/constants/theme';

export type BlurTarget = ComponentRef<typeof View>;

/** The view Android blurs. Glass must be rendered outside it, as a sibling. */
export const BlurTargetContext = createContext<RefObject<BlurTarget | null> | null>(null);

const hasLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
const ANDROID_CAN_BLUR = Platform.OS === 'android' && Number(Platform.Version) >= 31;

interface GlassSurfaceProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
}

/**
 * Floating glass for the nav bar, mini player and player controls.
 * Liquid Glass on iOS 26+, live blur elsewhere, and a near-solid panel when
 * blur is unavailable or the user asked for less transparency.
 */
export function GlassSurface({ children, style, radius = borderRadius.xl, intensity = 60 }: GlassSurfaceProps) {
  const { theme, isDark, reduceTransparency } = useThemeContext();
  const blurTarget = useContext(BlurTargetContext);
  const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden' };

  if (hasLiquidGlass && !reduceTransparency) {
    return (
      <View style={[shape, style]}>
        <GlassView style={StyleSheet.absoluteFill} colorScheme={isDark ? 'dark' : 'light'} tintColor={theme.glass.tint} />
        {children}
      </View>
    );
  }

  const tint = Platform.OS === 'android' ? theme.glass.tintAndroid : theme.glass.tint;
  const canBlur = !reduceTransparency && (Platform.OS === 'android' ? ANDROID_CAN_BLUR && !!blurTarget : true);

  return (
    <View style={[shape, styles.edge, { borderColor: theme.glass.border, borderTopColor: theme.glass.highlight }, style]}>
      {canBlur && (
        <BlurView
          style={StyleSheet.absoluteFill}
          intensity={intensity}
          // Android divides intensity by this; the default of 4 barely frosts.
          blurReductionFactor={1}
          tint={isDark ? 'dark' : 'light'}
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={blurTarget ?? undefined}
        />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: canBlur ? tint : theme.glass.solid }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ edge: { borderWidth: StyleSheet.hairlineWidth * 2 } });
