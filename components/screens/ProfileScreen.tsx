import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React, { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { languageLabel } from '@/configs/languages';
import { borderRadius, fontSize, fontWeight, iconSize, spacing, useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { useChromeInsets } from '@/hooks/useChromeInsets';
import { useDownloads, useFavorites, usePlaylists, useSettings } from '@/hooks/useStorage';
import { IconName } from '../glass/Controls';
import { AutoplaySwitch } from '../ui/AutoplaySwitch';
import { ScreenTitle } from '../ui/ScreenTitle';

function Group({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={[styles.groupTitle, { color: theme.text.secondary }]}>
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }]}>{children}</View>
    </View>
  );
}

interface SettingProps {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  control?: ReactNode;
}

function Setting({ icon, label, value, onPress, control }: SettingProps) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.setting, pressed && { backgroundColor: theme.glass.fill }]}>
      <View style={[styles.settingIcon, { backgroundColor: theme.glass.fillStrong }]}>
        <Ionicons name={icon} size={iconSize.sm} color={theme.accent.primary} />
      </View>
      <Text style={[styles.settingLabel, { color: theme.text.primary }]}>{label}</Text>
      {!!value && <Text style={[styles.settingValue, { color: theme.text.secondary }]}>{value}</Text>}
      {control ?? (onPress && <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />)}
    </Pressable>
  );
}

const THEME_LABEL = { auto: 'Match device', light: 'Light', dark: 'Dark' };

export default function ProfileScreen() {
  const theme = useTheme();
  const { contentBottom } = useChromeInsets();
  const { openSheet, toast } = useUI();
  const { settings, updateSettings } = useSettings();
  const { favorites } = useFavorites();
  const { playlists } = usePlaylists();
  const { downloads, getTotalSize, formatBytes } = useDownloads();

  const stats = [
    { label: 'Favorites', value: favorites.length },
    { label: 'Playlists', value: playlists.length },
    { label: 'Downloads', value: downloads.length },
  ];

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: contentBottom }}>
      <ScreenTitle title="Profile" />

      <View style={[styles.card, styles.stats, { backgroundColor: theme.glass.fill, borderColor: theme.glass.border }]}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.stat} accessible accessibilityLabel={`${stat.value} ${stat.label}`}>
            <Text style={[styles.statValue, { color: theme.text.primary }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: theme.text.secondary }]}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <Group title="Playback">
        <Setting icon="infinite" label="Autoplay similar songs" control={<AutoplaySwitch />} />
        <Setting icon="musical-notes" label="Streaming quality" value={settings?.audioQuality} onPress={() => openSheet({ type: 'audioQuality' })} />
        <Setting icon="download" label="Download quality" value={settings?.downloadQuality} onPress={() => openSheet({ type: 'downloadQuality' })} />
        <Setting icon="folder" label="Downloads use" value={formatBytes(getTotalSize())} />
      </Group>

      <Group title="App">
        <Setting icon="language" label="Music language" value={settings ? languageLabel(settings.language) : undefined} onPress={() => openSheet({ type: 'language' })} />
        <Setting icon="contrast" label="Appearance" value={settings ? THEME_LABEL[settings.theme] : undefined} onPress={() => openSheet({ type: 'theme' })} />
        <Setting
          icon="radio-button-on"
          label="Haptic feedback"
          control={
            <Switch
              accessibilityLabel="Haptic feedback"
              value={settings?.enableHaptics ?? true}
              onValueChange={(enableHaptics) => updateSettings({ enableHaptics }).catch(() => toast('Could not save the setting'))}
              trackColor={{ true: theme.accent.fill, false: theme.glass.track }}
              thumbColor="#FFFFFF"
            />
          }
        />
      </Group>

      <Group title="Advanced">
        <Setting icon="server" label="API endpoints" onPress={() => openSheet({ type: 'api' })} />
      </Group>

      <Text style={[styles.version, { color: theme.text.tertiary }]}>Melodify {Constants.expoConfig?.version}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: borderRadius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  stats: { flexDirection: 'row', marginHorizontal: spacing.xl, marginBottom: spacing.xxl, paddingVertical: spacing.xl },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.heavy },
  statLabel: { fontSize: fontSize.sm },
  group: { paddingHorizontal: spacing.xl, marginBottom: spacing.xxl },
  groupTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, marginBottom: spacing.sm, marginLeft: spacing.sm },
  setting: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  settingIcon: { width: 34, height: 34, borderRadius: borderRadius.sm, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1, fontSize: fontSize.base, fontWeight: fontWeight.medium },
  settingValue: { fontSize: fontSize.sm },
  version: { textAlign: 'center', fontSize: fontSize.xs },
});
