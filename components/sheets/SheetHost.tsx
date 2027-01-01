import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontSize, spacing, useTheme } from '@/constants/theme';
import { usePlayer } from '@/contexts/PlayerContext';
import { Sheet, useUI } from '@/contexts/UIContext';
import { getArtistNames, songTitle } from '@/utils/media';
import { PillButton } from '../glass/Controls';
import { GlassSheet } from '../glass/GlassSheet';
import { LyricsSheet } from './LyricsSheet';
import { AddToPlaylistSheet, CreatePlaylistSheet } from './PlaylistSheets';
import { QueueSheet } from './QueueSheet';
import { ApiSheet, AudioQualitySheet, DownloadQualitySheet, ThemeSheet } from './SettingsSheets';
import { SongOptionsSheet } from './SongOptionsSheet';

function ConfirmSheet({ sheet }: { sheet: Extract<Sheet, { type: 'confirm' }> }) {
  const theme = useTheme();
  const { closeSheet } = useUI();
  return (
    <View style={styles.confirm}>
      <Text style={[styles.message, { color: theme.text.secondary }]}>{sheet.message}</Text>
      <View style={styles.actions}>
        <PillButton label="Cancel" style={styles.flex} onPress={closeSheet} />
        <PillButton
          label={sheet.action}
          variant="danger"
          style={styles.flex}
          onPress={() => {
            closeSheet();
            sheet.onConfirm();
          }}
        />
      </View>
    </View>
  );
}

/** One modal for every sheet, so switching between them never stacks modals. */
export default function SheetHost() {
  const { sheet, closeSheet } = useUI();
  const { queue, clearQueue } = usePlayer();

  let title: string | undefined;
  let subtitle: string | undefined;
  let body: ReactNode = null;
  let action: ReactNode;
  let tall = false;

  switch (sheet?.type) {
    case 'queue':
      title = 'Queue';
      subtitle = `${queue.length} ${queue.length === 1 ? 'song' : 'songs'}`;
      action = queue.length > 1 && <PillButton label="Clear" onPress={clearQueue} />;
      tall = true;
      body = <QueueSheet />;
      break;
    case 'lyrics':
      title = songTitle(sheet.song);
      subtitle = getArtistNames(sheet.song);
      tall = true;
      body = <LyricsSheet songId={sheet.song.id} />;
      break;
    case 'options':
      title = songTitle(sheet.song);
      subtitle = getArtistNames(sheet.song);
      body = <SongOptionsSheet song={sheet.song} />;
      break;
    case 'addToPlaylist':
      title = 'Add to playlist';
      subtitle = songTitle(sheet.song);
      body = <AddToPlaylistSheet song={sheet.song} />;
      break;
    case 'createPlaylist':
      title = 'New playlist';
      body = <CreatePlaylistSheet song={sheet.song} />;
      break;
    case 'theme':
      title = 'Appearance';
      body = <ThemeSheet />;
      break;
    case 'audioQuality':
      title = 'Streaming quality';
      subtitle = 'Applies from the next song';
      body = <AudioQualitySheet />;
      break;
    case 'downloadQuality':
      title = 'Download quality';
      body = <DownloadQualitySheet />;
      break;
    case 'api':
      title = 'API endpoints';
      body = <ApiSheet />;
      break;
    case 'confirm':
      title = sheet.title;
      body = <ConfirmSheet sheet={sheet} />;
      break;
  }

  return (
    <GlassSheet visible={sheet !== null} title={title} subtitle={subtitle} action={action} tall={tall} onClose={closeSheet}>
      {body}
    </GlassSheet>
  );
}

const styles = StyleSheet.create({
  confirm: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs },
  message: { fontSize: fontSize.base, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  flex: { flex: 1 },
});
