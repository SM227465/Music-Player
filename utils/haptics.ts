import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { settingsService, STORAGE_KEYS } from '@/services/storage.service';
import { subscribeToStorage } from './observableStorage';

let enabled = true;
const sync = () => settingsService.getSettings().then((settings) => (enabled = settings.enableHaptics));

// No haptics on web, and storage is unavailable while web pages are pre-rendered.
if (Platform.OS !== 'web') {
  sync();
  subscribeToStorage(STORAGE_KEYS.SETTINGS, sync);
}

/** Light tap feedback, controlled by Profile > Haptic feedback. */
export function tapFeedback() {
  if (enabled && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
