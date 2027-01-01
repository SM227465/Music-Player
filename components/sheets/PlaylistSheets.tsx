import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { borderRadius, fontSize, spacing, useTheme } from '@/constants/theme';
import { useUI } from '@/contexts/UIContext';
import { usePlaylists } from '@/hooks/useStorage';
import { playlistService } from '@/services/storage.service';
import { Song } from '@/types/searchSong';
import { PillButton } from '../glass/Controls';
import { MenuRow } from './MenuRow';

export function AddToPlaylistSheet({ song }: { song: Song }) {
  const { openSheet, closeSheet, toast } = useUI();
  const { playlists } = usePlaylists();

  const add = async (id: string, name: string) => {
    closeSheet();
    try {
      await playlistService.addSongToPlaylist(id, song);
      toast(`Added to ${name}`);
    } catch {
      toast('Could not add the song. Try again.');
    }
  };

  return (
    <ScrollView bounces={false}>
      <MenuRow icon="add" label="New playlist" onPress={() => openSheet({ type: 'createPlaylist', song })} />
      {playlists.map((playlist) => {
        const contains = playlist.songs.some((item) => item.id === song.id);
        return (
          <MenuRow
            key={playlist.id}
            icon="musical-notes-outline"
            label={playlist.name}
            detail={contains ? 'Already added' : `${playlist.songs.length} songs`}
            selected={contains}
            disabled={contains}
            onPress={() => add(playlist.id, playlist.name)}
          />
        );
      })}
    </ScrollView>
  );
}

export function CreatePlaylistSheet({ song }: { song?: Song }) {
  const theme = useTheme();
  const { closeSheet, toast } = useUI();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const input = [styles.input, { color: theme.text.primary, backgroundColor: theme.glass.fill, borderColor: theme.glass.border }];

  const create = async () => {
    const title = name.trim();
    if (!title) return;
    closeSheet();
    try {
      const playlist = await playlistService.createPlaylist(title, description.trim() || undefined);
      if (song) await playlistService.addSongToPlaylist(playlist.id, song);
      toast(song ? `Added to ${title}` : `Created ${title}`);
    } catch {
      toast('Could not create the playlist. Try again.');
    }
  };

  return (
    <View style={styles.form}>
      <TextInput
        style={input}
        value={name}
        onChangeText={setName}
        placeholder="Playlist name"
        accessibilityLabel="Playlist name"
        placeholderTextColor={theme.text.tertiary}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={create}
      />
      <TextInput
        style={input}
        value={description}
        onChangeText={setDescription}
        placeholder="Description (optional)"
        accessibilityLabel="Description, optional"
        placeholderTextColor={theme.text.tertiary}
        maxLength={140}
      />
      <PillButton label="Create playlist" variant="accent" onPress={create} disabled={!name.trim()} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: spacing.xl, paddingTop: spacing.sm, gap: spacing.md },
  input: { minHeight: 50, borderRadius: borderRadius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg, fontSize: fontSize.base },
});
