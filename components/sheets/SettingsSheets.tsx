import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DEFAULT_ASSISTANCE_API, DEFAULT_BASE_API } from '@/configs/endpoints';
import { LANGUAGES } from '@/configs/languages';
import { borderRadius, fontSize, fontWeight, spacing, useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { useApiConfig, useSettings } from '@/hooks/useStorage';
import { ApiConfig, AppSettings } from '@/services/storage.service';
import { queryClient } from '@/utils/queryClient';
import { PillButton } from '../glass/Controls';
import { MenuRow } from './MenuRow';

const THEMES = [
  { value: 'auto', label: 'Match device', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
] as const;

const QUALITY_DETAIL: Record<AppSettings['audioQuality'], string> = {
  '320kbps': 'Best sound, most data',
  '160kbps': 'High',
  '96kbps': 'Balanced',
  '48kbps': 'Data saver',
  '12kbps': 'Lowest, for very slow connections',
};

function useSaveSetting() {
  const { settings, updateSettings } = useSettings();
  const { closeSheet, toast } = useUI();
  const save = (updates: Partial<AppSettings>) => {
    closeSheet();
    updateSettings(updates).catch(() => toast('Could not save the setting'));
  };
  return { settings, save };
}

export function ThemeSheet() {
  const { settings, save } = useSaveSetting();
  return THEMES.map(({ value, label, icon }) => (
    <MenuRow key={value} icon={icon} label={label} selected={settings?.theme === value} onPress={() => save({ theme: value })} />
  ));
}

export function LanguageSheet() {
  const { settings, save } = useSaveSetting();
  return (
    <ScrollView bounces={false}>
      {LANGUAGES.map(({ value, label, native }) => (
        <MenuRow key={value} icon="language-outline" label={label} detail={native === label ? undefined : native} selected={settings?.language === value} onPress={() => save({ language: value })} />
      ))}
    </ScrollView>
  );
}

export function AudioQualitySheet() {
  const { settings, save } = useSaveSetting();
  return (['320kbps', '160kbps', '96kbps', '48kbps', '12kbps'] as const).map((quality) => (
    <MenuRow key={quality} icon="musical-note-outline" label={quality} detail={QUALITY_DETAIL[quality]} selected={settings?.audioQuality === quality} onPress={() => save({ audioQuality: quality })} />
  ));
}

export function DownloadQualitySheet() {
  const { settings, save } = useSaveSetting();
  return (['320kbps', '160kbps', '96kbps'] as const).map((quality) => (
    <MenuRow key={quality} icon="download-outline" label={quality} detail={QUALITY_DETAIL[quality]} selected={settings?.downloadQuality === quality} onPress={() => save({ downloadQuality: quality })} />
  ));
}

const isHttpUrl = (value: string) => /^https?:\/\/[^\s/]+/i.test(value.trim());

function ApiForm({ initial }: { initial: ApiConfig }) {
  const theme = useTheme();
  const { closeSheet, toast } = useUI();
  const { updateApiConfig, resetToDefaults } = useApiConfig();
  const [home, setHome] = useState(initial.assistanceApiUrl);
  const [base, setBase] = useState(initial.baseApiUrl);
  const valid = isHttpUrl(home) && isHttpUrl(base);
  const input = [styles.input, { color: theme.text.primary, backgroundColor: theme.glass.fill, borderColor: theme.glass.border }];

  const apply = async (change: () => Promise<void>, message: string) => {
    closeSheet();
    try {
      await change();
      await queryClient.resetQueries();
      toast(message);
    } catch {
      toast('Could not save the endpoints');
    }
  };

  return (
    <View style={styles.form}>
      <Text style={[styles.warning, { color: theme.text.secondary }]}>Changing these can stop search and playback from working.</Text>
      <Text style={[styles.label, { color: theme.text.primary }]}>Home feed</Text>
      <TextInput style={input} value={home} onChangeText={setHome} placeholder={DEFAULT_ASSISTANCE_API} placeholderTextColor={theme.text.tertiary} accessibilityLabel="Home feed URL" autoCapitalize="none" autoCorrect={false} inputMode="url" />
      <Text style={[styles.label, { color: theme.text.primary }]}>Search, albums and artists</Text>
      <TextInput style={input} value={base} onChangeText={setBase} placeholder={DEFAULT_BASE_API} placeholderTextColor={theme.text.tertiary} accessibilityLabel="Search, albums and artists URL" autoCapitalize="none" autoCorrect={false} inputMode="url" />
      <View style={styles.actions}>
        <PillButton label="Reset" style={styles.flex} onPress={() => apply(resetToDefaults, 'Endpoints reset')} />
        <PillButton label="Save" variant="accent" style={styles.flex} disabled={!valid} onPress={() => apply(() => updateApiConfig({ assistanceApiUrl: home.trim(), baseApiUrl: base.trim() }), 'Endpoints saved')} />
      </View>
    </View>
  );
}

export function ApiSheet() {
  const { apiConfig, loading } = useApiConfig();
  return loading ? null : <ApiForm initial={apiConfig} />;
}

const styles = StyleSheet.create({
  form: { padding: spacing.xl, paddingTop: 0, gap: spacing.sm },
  warning: { fontSize: fontSize.sm, lineHeight: 19 },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, marginTop: spacing.sm },
  input: { minHeight: 50, borderRadius: borderRadius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg, fontSize: 14 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  flex: { flex: 1 },
});
