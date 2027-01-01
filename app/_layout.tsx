import { QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ErrorBoundary, FallbackProps } from 'react-error-boundary';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EmptyState, PillButton } from '@/components/glass/Controls';
import { useTheme } from '@/constants/theme';
import { PlayerProvider } from '@/contexts/PlayerContext';
import { ThemeProvider, useThemeContext } from '@/contexts/ThemeContext';
import { UIProvider } from '@/contexts/UIContext';
import { apiConfigService } from '@/services/storage.service';
import { apiEndpoints } from '@/configs/endpoints';
import { queryClient } from '@/utils/queryClient';

SplashScreen.preventAutoHideAsync().catch(() => {});

function ErrorFallback({ resetErrorBoundary }: FallbackProps) {
  const theme = useTheme();
  return (
    <View style={[styles.fallback, { backgroundColor: theme.background.primary }]}>
      <EmptyState
        icon="alert-circle-outline"
        title="Something went wrong"
        message="Melodify hit an unexpected error. Your library is safe."
        action={<PillButton label="Reload" icon="refresh" variant="accent" onPress={resetErrorBoundary} />}
      />
    </View>
  );
}

/** Holds the splash until the saved theme and API endpoints are loaded. */
function Ready({ children }: { children: ReactNode }) {
  const { isReady, isDark } = useThemeContext();
  const [endpointsReady, setEndpointsReady] = useState(false);

  useEffect(() => {
    apiConfigService
      .getApiConfig()
      .then(apiEndpoints.apply)
      .finally(() => setEndpointsReady(true));
  }, []);

  const ready = isReady && endpointsReady;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {ready && children}
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <ThemeProvider>
            <Ready>
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <UIProvider>
                  <PlayerProvider>
                    <Slot />
                  </PlayerProvider>
                </UIProvider>
              </ErrorBoundary>
            </Ready>
          </ThemeProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fallback: { flex: 1, justifyContent: 'center' },
});
