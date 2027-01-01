export const darkTheme = {
  background: { primary: '#0A0A0C', secondary: '#141416', tertiary: '#222225', elevated: '#1A1A1D', overlay: 'rgba(0, 0, 0, 0.6)' },
  text: { primary: '#FFFFFF', secondary: 'rgba(255, 255, 255, 0.72)', tertiary: 'rgba(255, 255, 255, 0.56)' },
  /** Rose from the app icon. `primary` is for text and icons, `fill` for solid controls with `onFill` on top. */
  accent: { primary: '#FF5C82', fill: '#E6004F', onFill: '#FFFFFF', success: '#34D399', warning: '#FBBF24', error: '#FF8A5C', info: '#7DB7FF' },
  gradient: { start: '#4A0F1E', middle: '#1A0D11', end: '#0A0A0C' },
  glass: {
    /** Inline cards and rows: translucent, never blurred. */
    fill: 'rgba(255, 255, 255, 0.08)',
    fillStrong: 'rgba(255, 255, 255, 0.15)',
    /** Tint laid over a live blur. */
    tint: 'rgba(20, 20, 23, 0.46)',
    /** Android's blur is lighter than iOS's, so it needs more tint to hide text scrolling beneath. */
    tintAndroid: 'rgba(20, 20, 23, 0.68)',
    /** Used when blur is unavailable or Reduce Transparency is on. */
    solid: 'rgba(28, 28, 31, 0.97)',
    border: 'rgba(255, 255, 255, 0.16)',
    highlight: 'rgba(255, 255, 255, 0.34)',
    track: 'rgba(255, 255, 255, 0.24)',
  },
  /** Gradient over the blurred artwork that keeps text readable. */
  scrim: ['rgba(10, 10, 12, 0.45)', 'rgba(10, 10, 12, 0.74)', 'rgba(10, 10, 12, 0.94)'] as [string, string, string],
  shadow: { color: '#000000', opacity: 0.4 },
};

export type Theme = typeof darkTheme;

export const lightTheme: Theme = {
  background: { primary: '#F7F6F6', secondary: '#FFFFFF', tertiary: '#E8E6E6', elevated: '#FFFFFF', overlay: 'rgba(20, 18, 19, 0.35)' },
  text: { primary: '#171516', secondary: 'rgba(23, 21, 22, 0.76)', tertiary: 'rgba(23, 21, 22, 0.66)' },
  accent: { primary: '#C80045', fill: '#E6004F', onFill: '#FFFFFF', success: '#047857', warning: '#B45309', error: '#B3330A', info: '#1D4ED8' },
  gradient: { start: '#FFD0D8', middle: '#FBEBED', end: '#F7F6F6' },
  glass: {
    fill: 'rgba(255, 255, 255, 0.55)',
    fillStrong: 'rgba(255, 255, 255, 0.82)',
    tint: 'rgba(255, 255, 255, 0.5)',
    tintAndroid: 'rgba(255, 255, 255, 0.72)',
    solid: 'rgba(252, 251, 251, 0.98)',
    border: 'rgba(23, 21, 22, 0.12)',
    highlight: 'rgba(255, 255, 255, 0.95)',
    track: 'rgba(23, 21, 22, 0.18)',
  },
  scrim: ['rgba(247, 246, 246, 0.72)', 'rgba(247, 246, 246, 0.86)', 'rgba(247, 246, 246, 0.96)'],
  shadow: { color: '#1A1214', opacity: 0.16 },
};

// Re-exported here so components have a single import for theme values.
// Must stay below the theme objects, which ThemeContext imports.
export { useTheme, useThemeContext } from '@/contexts/ThemeContext';

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, xxxxl: 40 };

export const borderRadius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 26, xxl: 32, full: 9999 };

export const fontSize = { xs: 12, sm: 13, base: 15, lg: 17, xl: 21, xxl: 26, xxxl: 32, xxxxl: 38 };

export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};

export const iconSize = { xs: 16, sm: 20, md: 24, lg: 28, xl: 32, xxl: 40 };

/** Heights of the floating chrome, used to pad scroll content beneath it. */
export const layout = { navBar: 62, miniPlayer: 64, gap: 8, touch: 44 };
