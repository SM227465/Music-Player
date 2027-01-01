import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, spacing } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';

/** Space screens leave for the status bar and the floating nav bar and mini player. */
export function useChromeInsets() {
  const insets = useSafeAreaInsets();
  const { currentTrack } = usePlayer();
  const navBottom = Math.max(insets.bottom, spacing.md);
  const chrome = navBottom + layout.navBar + (currentTrack ? layout.miniPlayer + layout.gap : 0);
  return { top: insets.top, navBottom, chrome, contentBottom: chrome + spacing.xxl };
}
