export const darkTheme = {
  background: { primary: '#0B0714', secondary: '#151022', tertiary: '#211A33', elevated: '#191327', overlay: 'rgba(5, 2, 12, 0.6)' },
  text: { primary: '#FFFFFF', secondary: 'rgba(255, 255, 255, 0.72)', tertiary: 'rgba(255, 255, 255, 0.56)', inverse: '#160C2B', accent: '#C4B5FD' },
  accent: { primary: '#B79CFF', secondary: '#8B5CF6', tertiary: '#7C3AED', success: '#34D399', warning: '#FBBF24', error: '#FF8A9B', info: '#7DB7FF' },
  gradient: { start: '#4C1D95', middle: '#1E1038', end: '#0B0714' },
  glass: {
    /** Inline cards and rows: translucent, never blurred. */
    fill: 'rgba(255, 255, 255, 0.08)',
    fillStrong: 'rgba(255, 255, 255, 0.15)',
    /** Tint laid over a live blur. */
    tint: 'rgba(28, 18, 48, 0.42)',
    /** Used when blur is unavailable or Reduce Transparency is on. */
    solid: 'rgba(30, 22, 48, 0.97)',
    border: 'rgba(255, 255, 255, 0.16)',
    highlight: 'rgba(255, 255, 255, 0.34)',
    track: 'rgba(255, 255, 255, 0.24)',
  },
  /** Gradient over the blurred artwork that keeps text readable. */
  scrim: ['rgba(11, 7, 20, 0.45)', 'rgba(11, 7, 20, 0.74)', 'rgba(11, 7, 20, 0.94)'] as [string, string, string],
  shadow: { color: '#000000', opacity: 0.4 },
};

export type Theme = typeof darkTheme;

export const lightTheme: Theme = {
  background: { primary: '#F5F1FC', secondary: '#FFFFFF', tertiary: '#E9E2F7', elevated: '#FFFFFF', overlay: 'rgba(33, 20, 61, 0.35)' },
  text: { primary: '#1B1130', secondary: 'rgba(27, 17, 48, 0.76)', tertiary: 'rgba(27, 17, 48, 0.64)', inverse: '#FFFFFF', accent: '#6D28D9' },
  accent: { primary: '#6D35DE', secondary: '#7C3AED', tertiary: '#5B21B6', success: '#047857', warning: '#B45309', error: '#C81E43', info: '#1D4ED8' },
  gradient: { start: '#D9C8FF', middle: '#EDE5FC', end: '#F5F1FC' },
  glass: {
    fill: 'rgba(255, 255, 255, 0.55)',
    fillStrong: 'rgba(255, 255, 255, 0.82)',
    tint: 'rgba(255, 255, 255, 0.5)',
    solid: 'rgba(250, 247, 255, 0.98)',
    border: 'rgba(91, 33, 182, 0.14)',
    highlight: 'rgba(255, 255, 255, 0.95)',
    track: 'rgba(27, 17, 48, 0.18)',
  },
  scrim: ['rgba(245, 241, 252, 0.72)', 'rgba(245, 241, 252, 0.86)', 'rgba(245, 241, 252, 0.96)'],
  shadow: { color: '#2E1065', opacity: 0.16 },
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
