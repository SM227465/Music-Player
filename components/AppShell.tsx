import { BlurTargetView } from 'expo-blur';
import React, { ReactNode, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { layout, spacing } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { Tab, useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { getImageUrl } from '@/utils/media';
import { ArtworkBackdrop } from './glass/ArtworkBackdrop';
import { BlurTarget, BlurTargetContext } from './glass/GlassSurface';
import { DetailScreen } from './screens/DetailScreens';
import HomeScreen from './screens/HomeScreen';
import LibraryScreen from './screens/LibraryScreen';
import ProfileScreen from './screens/ProfileScreen';
import SearchScreen from './screens/SearchScreen';
import SheetHost from './sheets/SheetHost';
import MiniPlayer from './ui/MiniPlayer';
import NavigationBar from './ui/NavigationBar';
import NoInternetBanner from './ui/NoInternetBanner';
import NowPlayingScreen from './ui/NowPlayingScreen';
import ToastHost from './ui/ToastHost';

const SCREENS: Record<Tab, () => ReactNode> = {
  home: HomeScreen,
  search: SearchScreen,
  library: LibraryScreen,
  profile: ProfileScreen,
};

/** Keeps each visited screen mounted, so scroll position and input survive tab changes. */
function Tabs() {
  const { tab, details } = useUI();
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);

  return (
    <>
      {visited.map((key) => {
        const Screen = SCREENS[key];
        const isShown = key === tab && details.length === 0;
        return (
          <View key={key} style={[StyleSheet.absoluteFill, !isShown && styles.hidden]}>
            <Screen />
          </View>
        );
      })}
      {details.map((detail, index) => (
        <Animated.View key={index} entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} style={[StyleSheet.absoluteFill, index < details.length - 1 && styles.hidden]}>
          <DetailScreen detail={detail} />
        </Animated.View>
      ))}
    </>
  );
}

export default function AppShell() {
  const blurTarget = useRef<BlurTarget>(null);
  const { currentTrack } = usePlayer();
  const { isPlayerOpen } = useUI();
  const { isOffline } = useNetworkStatus();
  const { navBottom, chrome } = useChromeInsets();

  return (
    <View style={styles.fill}>
      <BlurTargetView ref={blurTarget} style={styles.fill}>
        <ArtworkBackdrop uri={getImageUrl(currentTrack?.image)} />
        <Tabs />
      </BlurTargetView>

      {/* Glass lives outside the blur target: Android cannot blur a view from inside itself. */}
      <BlurTargetContext.Provider value={blurTarget}>
        <View style={[styles.chrome, { bottom: navBottom }]} pointerEvents="box-none" importantForAccessibility={isPlayerOpen ? 'no-hide-descendants' : 'auto'}>
          <MiniPlayer />
          <NavigationBar />
        </View>
        <NoInternetBanner isVisible={isOffline} bottom={chrome + spacing.sm} />
      </BlurTargetContext.Provider>

      <NowPlayingScreen />
      <BlurTargetContext.Provider value={null}>
        <ToastHost bottom={chrome + spacing.md + (isOffline ? layout.touch : 0)} />
      </BlurTargetContext.Provider>
      <SheetHost />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
  chrome: { position: 'absolute', left: spacing.md, right: spacing.md, gap: layout.gap },
});
