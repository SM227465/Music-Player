import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import { darkTheme, lightTheme, Theme } from '@/constants/theme';
import { useSettings } from '@/hooks/useStorage';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  /** False until the saved theme has been read, so the splash can stay up. */
  isReady: boolean;
  reduceTransparency: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const deviceColorScheme = useColorScheme();
  const { settings } = useSettings();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then(setReduceTransparency)
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
    return () => subscription?.remove();
  }, []);

  const mode = settings?.theme ?? 'auto';
  const isDark = mode === 'auto' ? deviceColorScheme !== 'light' : mode === 'dark';
  const isReady = settings !== null;

  const value = useMemo(
    () => ({ theme: isDark ? darkTheme : lightTheme, isDark, isReady, reduceTransparency }),
    [isDark, isReady, reduceTransparency]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useThemeContext must be used within a ThemeProvider');
  return context;
}

export const useTheme = () => useThemeContext().theme;
