import React from 'react';
import { Switch } from 'react-native';

import { useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { useSettings } from '@/hooks/useStorage';

export function AutoplaySwitch() {
  const theme = useTheme();
  const { toast } = useUI();
  const { settings, updateSettings } = useSettings();
  return (
    <Switch
      accessibilityLabel="Autoplay similar songs"
      value={settings?.autoplay ?? true}
      onValueChange={(autoplay) => updateSettings({ autoplay }).catch(() => toast('Could not save the setting'))}
      trackColor={{ true: theme.accent.fill, false: theme.glass.track }}
      thumbColor="#FFFFFF"
    />
  );
}
