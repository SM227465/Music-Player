import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import MediaControls from '@/modules/expo-media-controls/src/index';
import { downloadService } from '@/services/download.service';
import { getSimilarSongs } from '@/services/similar.service';
import { historyService, settingsService } from '@/services/storage.service';
import { Song } from '@/types/searchSong';
import { getArtistNames, getImageUrl, pickAudioUrl, shuffled, songTitle } from '@/utils/media';
import { useSettings } from './useStorage';

export type RepeatMode = 'off' | 'all' | 'one';

interface QueueState {
  songs: Song[];
  index: number;
  /** Play order before shuffle was switched on; null while shuffle is off. */
  original: Song[] | null;
}

const EMPTY_QUEUE: QueueState = { songs: [], index: 0, original: null };

// Kept beside the songs rather than on them, so the mark is never saved to history or playlists.
const autoplaySongs = new WeakSet<Song>();

/** True for songs autoplay added to the queue. */
export const isAutoplaySong = (song: Song) => autoplaySongs.has(song);

/** Where autoplay's upcoming songs begin; the listener's own songs go before this. */
function autoplayStart({ songs, index }: QueueState): number {
  const start = songs.findIndex((song, i) => i > index && autoplaySongs.has(song));
  return start < 0 ? songs.length : start;
}

/** How far the lock screen's own clock may be from the song before it is corrected. */
const LOCK_SCREEN_TOLERANCE_SECONDS = 1;

async function resolveSource(song: Song): Promise<string | undefined> {
  const [settings, downloaded] = await Promise.all([
    settingsService.getSettings(),
    downloadService.getDownloadedSong(song.id).catch(() => null),
  ]);
  return downloaded?.localUri || pickAudioUrl(song, settings.audioQuality);
}

export function useAudioPlayerBackground({ onError }: { onError: (message: string) => void }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const [queueState, setQueueState] = useState<QueueState>(EMPTY_QUEUE);
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [repeatMode, setRepeatModeState] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(1);

  // Native callbacks can fire while the app is in the background, so the
  // source of truth for them lives in refs rather than in rendered state.
  const queueRef = useRef<QueueState>(EMPTY_QUEUE);
  const trackRef = useRef<Song | null>(null);
  const repeatRef = useRef<RepeatMode>('off');
  const loadIdRef = useRef(0);
  const autoplayRef = useRef(false);
  // What the lock screen was last told. From there it counts on by itself.
  const lockScreenRef = useRef<{ isPlaying: boolean; position: number; at: number } | null>(null);
  const extendingRef = useRef<{ song: Song; done: Promise<void> } | null>(null);
  const { settings } = useSettings();
  const autoplay = settings?.autoplay ?? false;

  const commitQueue = useCallback((next: QueueState) => {
    queueRef.current = next;
    setQueueState(next);
  }, []);

  const tellLockScreen = useCallback((isPlaying: boolean, position: number) => {
    lockScreenRef.current = { isPlaying, position, at: Date.now() };
    MediaControls.updatePlaybackState(isPlaying, position).catch(() => false);
  }, []);

  const stopAndClear = useCallback(async () => {
    loadIdRef.current += 1;
    player.pause();
    trackRef.current = null;
    setCurrentTrack(null);
    setIsPreparing(false);
    commitQueue({ ...EMPTY_QUEUE, original: queueRef.current.original ? [] : null });
    await MediaControls.clearNowPlaying().catch(() => false);
  }, [commitQueue, player]);

  /** Adds similar songs once the last song in the queue is playing. */
  const extendQueue = useCallback(async () => {
    const canExtend = (song: Song | undefined) => {
      const { songs, index } = queueRef.current;
      return !!song && songs[index] === song && index === songs.length - 1 && autoplayRef.current && repeatRef.current === 'off';
    };
    const song = queueRef.current.songs[queueRef.current.index];
    if (!canExtend(song)) return;
    if (extendingRef.current?.song === song) return extendingRef.current.done;

    const done = (async () => {
      const similar = await getSimilarSongs(song, new Set(queueRef.current.songs.map(({ id }) => id)));
      if (extendingRef.current?.song === song) extendingRef.current = null;
      // The queue may have changed while these were loading.
      if (similar.length === 0 || !canExtend(song)) return;
      similar.forEach((item) => autoplaySongs.add(item));
      commitQueue({ ...queueRef.current, songs: [...queueRef.current.songs, ...similar] });
    })();
    extendingRef.current = { song, done };
    return done;
  }, [commitQueue]);

  const dropAutoplay = useCallback(() => {
    const state = queueRef.current;
    const songs = state.songs.filter((song, i) => i <= state.index || !autoplaySongs.has(song));
    if (songs.length !== state.songs.length) commitQueue({ ...state, songs });
  }, [commitQueue]);

  useEffect(() => {
    autoplayRef.current = autoplay;
    if (autoplay) void extendQueue();
    else dropAutoplay();
  }, [autoplay, dropAutoplay, extendQueue]);

  const loadTrack = useCallback(
    async (song: Song) => {
      const loadId = ++loadIdRef.current;
      setIsPreparing(true);
      trackRef.current = song;
      setCurrentTrack(song);

      try {
        // Re-applied per track: required for transitions while the phone is locked.
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
        });
        const uri = await resolveSource(song);
        if (loadId !== loadIdRef.current) return; // a newer track was requested
        if (!uri) {
          player.pause();
          onError(`"${songTitle(song)}" is not available to play`);
          return;
        }

        player.replace({ uri });
        player.play();

        void extendQueue();
        historyService.addToHistory(song).catch(() => {});
        MediaControls.updateNowPlaying({
          title: songTitle(song),
          artist: getArtistNames(song),
          album: song.album?.name || '',
          artworkUrl: getImageUrl(song.image),
          duration: song.duration || 0,
        })
          .then(() => {
            // It starts the lock screen at zero, but only once the artwork has loaded.
            if (loadId === loadIdRef.current) tellLockScreen(player.playing, player.currentTime);
          })
          .catch((error) => console.error('Failed to update now playing:', error));
      } catch (error) {
        console.error('Error playing audio:', error);
        if (loadId === loadIdRef.current) onError('Playback failed. Check your connection and try again.');
      } finally {
        if (loadId === loadIdRef.current) setIsPreparing(false);
      }
    },
    [extendQueue, onError, player, tellLockScreen]
  );

  const playSongAtIndex = useCallback(
    async (index: number) => {
      const { songs } = queueRef.current;
      if (index < 0 || index >= songs.length) return;
      commitQueue({ ...queueRef.current, index });
      await loadTrack(songs[index]);
    },
    [commitQueue, loadTrack]
  );

  const playQueue = useCallback(
    async (songs: Song[], startIndex = 0, options: { shuffle?: boolean } = {}) => {
      if (songs.length === 0) return;
      const shuffle = options.shuffle ?? queueRef.current.original !== null;

      if (shuffle) {
        const start = options.shuffle ? Math.floor(Math.random() * songs.length) : startIndex;
        const rest = songs.filter((_, i) => i !== start);
        commitQueue({ songs: [songs[start], ...shuffled(rest)], index: 0, original: songs });
      } else {
        commitQueue({ songs, index: startIndex, original: null });
      }
      await loadTrack(queueRef.current.songs[queueRef.current.index]);
    },
    [commitQueue, loadTrack]
  );

  /** Plays one song. With `context`, the rest of the list follows it. */
  const playAudio = useCallback(
    async (song: Song, context?: Song[]) => {
      const index = context?.findIndex((item) => item.id === song.id) ?? -1;
      const inContext = !!context && context.length > 1 && index >= 0;
      await playQueue(inContext ? context : [song], inContext ? index : 0);
    },
    [playQueue]
  );

  const nextIndex = useCallback((): number | null => {
    const { songs, index } = queueRef.current;
    if (index < songs.length - 1) return index + 1;
    return repeatRef.current === 'all' && songs.length > 0 ? 0 : null;
  }, []);

  const playNext = useCallback(async () => {
    const next = nextIndex();
    if (next !== null) await playSongAtIndex(next);
  }, [nextIndex, playSongAtIndex]);

  const seekTo = useCallback(
    async (seconds: number) => {
      await player.seekTo(seconds);
    },
    [player]
  );

  const playPrevious = useCallback(async () => {
    const { songs, index } = queueRef.current;
    if (player.currentTime > 3 || (index === 0 && repeatRef.current !== 'all')) {
      await seekTo(0);
    } else {
      await playSongAtIndex(index > 0 ? index - 1 : songs.length - 1);
    }
  }, [playSongAtIndex, player, seekTo]);

  const handleTrackEnd = useCallback(async () => {
    if (repeatRef.current === 'one') {
      await seekTo(0);
      player.play();
      return;
    }
    const ended = trackRef.current;
    if (nextIndex() === null) await extendQueue();
    if (trackRef.current !== ended) return; // another song was started meanwhile
    const next = nextIndex();
    // No timers here: Android pauses them while the phone is locked.
    if (next !== null) await playSongAtIndex(next);
  }, [extendQueue, nextIndex, playSongAtIndex, player, seekTo]);

  const resumeAudio = useCallback(async () => {
    if (!trackRef.current) return;
    // After the last track ends the player sits at the end of the file.
    if (player.duration > 0 && player.currentTime >= player.duration - 0.5) await player.seekTo(0);
    player.play();
  }, [player]);

  const togglePlayPause = useCallback(async () => {
    if (player.playing) player.pause();
    else await resumeAudio();
  }, [player, resumeAudio]);

  const toggleShuffle = useCallback(() => {
    const { songs, index, original } = queueRef.current;
    if (original) {
      // Restore the original order, dropping removed songs and keeping added ones.
      const remaining = new Set(songs);
      const known = new Set(original);
      const restored = [...original.filter((s) => remaining.has(s)), ...songs.filter((s) => !known.has(s))];
      commitQueue({ songs: restored, index: Math.max(0, restored.indexOf(songs[index])), original: null });
    } else {
      const start = autoplayStart(queueRef.current);
      commitQueue({
        songs: [...songs.slice(0, index + 1), ...shuffled(songs.slice(index + 1, start)), ...songs.slice(start)],
        index,
        original: songs,
      });
    }
  }, [commitQueue]);

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const next = order[(order.indexOf(repeatRef.current) + 1) % order.length];
    repeatRef.current = next;
    setRepeatModeState(next);
    // Repeating the queue should repeat only what the listener chose.
    if (next === 'all') dropAutoplay();
    else void extendQueue();
  }, [dropAutoplay, extendQueue]);

  const addToQueue = useCallback(
    async (song: Song) => {
      if (!trackRef.current) return playQueue([song]);
      const state = queueRef.current;
      const start = autoplayStart(state);
      commitQueue({ ...state, songs: [...state.songs.slice(0, start), { ...song }, ...state.songs.slice(start)] });
    },
    [commitQueue, playQueue]
  );

  const playAfterCurrent = useCallback(
    async (song: Song) => {
      if (!trackRef.current) return playQueue([song]);
      const state = queueRef.current;
      const songs = [...state.songs];
      songs.splice(state.index + 1, 0, { ...song });
      commitQueue({ ...state, songs });
    },
    [commitQueue, playQueue]
  );

  const removeFromQueue = useCallback(
    async (removed: number) => {
      const { songs, index, original } = queueRef.current;
      const next = songs.filter((_, i) => i !== removed);
      if (next.length === 0) return stopAndClear();
      const nextPosition = removed < index ? index - 1 : Math.min(index, next.length - 1);
      commitQueue({ songs: next, index: nextPosition, original });
      if (removed === index) await playSongAtIndex(nextPosition);
    },
    [commitQueue, playSongAtIndex, stopAndClear]
  );

  /** Drops everything except the song that is playing. */
  const clearQueue = useCallback(() => {
    const { songs, index, original } = queueRef.current;
    const current = songs[index] ? [songs[index]] : [];
    commitQueue({ songs: current, index: 0, original: original ? current : null });
  }, [commitQueue]);

  const setVolume = useCallback(
    (level: number) => {
      // expo-audio players are mutable native objects; volume is a plain setter.
      Object.assign(player, { volume: level });
      setVolumeState(level);
    },
    [player]
  );

  // Listen directly so nothing is lost to render batching, or while the phone is locked.
  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', ({ playing, currentTime, didJustFinish }) => {
      if (!trackRef.current) return;
      const shown = lockScreenRef.current;
      const shownTime = shown ? shown.position + (shown.isPlaying ? (Date.now() - shown.at) / 1000 : 0) : Infinity;
      if (shown?.isPlaying !== playing || Math.abs(shownTime - currentTime) > LOCK_SCREEN_TOLERANCE_SECONDS) {
        tellLockScreen(playing, currentTime);
      }
      if (didJustFinish) handleTrackEnd();
    });
    return () => subscription.remove();
  }, [handleTrackEnd, player, tellLockScreen]);

  useEffect(() => {
    const subscriptions = [
      MediaControls.onPlay(() => void resumeAudio()),
      MediaControls.onPause(() => player.pause()),
      MediaControls.onNext(() => void playNext()),
      MediaControls.onPrevious(() => void playPrevious()),
      MediaControls.onSeek((event) => {
        if (event.position !== undefined) seekTo(event.position);
      }),
      MediaControls.onStop(() => void stopAndClear()),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [playNext, playPrevious, player, resumeAudio, seekTo, stopAndClear]);

  useEffect(
    () => () => {
      MediaControls.clearNowPlaying().catch(() => false);
    },
    []
  );

  const isPlaying = status.playing;
  const isLoading = isPreparing || (!!currentTrack && status.isBuffering && !status.playing);
  const { songs: queue, index: currentIndex } = queueState;
  const isShuffled = queueState.original !== null;
  const hasNext = currentIndex < queue.length - 1 || (repeatMode === 'all' && queue.length > 0);

  // Everything except the ticking position, so screens only re-render on real changes.
  const controls = useMemo(
    () => ({
      currentTrack,
      isPlaying,
      isLoading,
      queue,
      currentIndex,
      isShuffled,
      repeatMode,
      volume,
      hasNext,
      playAudio,
      playQueue,
      playSongAtIndex,
      playNext,
      playPrevious,
      playAfterCurrent,
      addToQueue,
      removeFromQueue,
      clearQueue,
      togglePlayPause,
      toggleShuffle,
      cycleRepeat,
      seekTo,
      setVolume,
      stopAndClear,
    }),
    [
      currentTrack, isPlaying, isLoading, queue, currentIndex, isShuffled, repeatMode, volume, hasNext,
      playAudio, playQueue, playSongAtIndex, playNext, playPrevious, playAfterCurrent,
      addToQueue, removeFromQueue, clearQueue, togglePlayPause, toggleShuffle, cycleRepeat, seekTo,
      setVolume, stopAndClear,
    ]
  );

  const trackDuration = currentTrack?.duration || 0;
  const duration = !isPreparing && status.duration > 0 ? status.duration : trackDuration;
  const position = isPreparing ? 0 : status.currentTime;
  const progress = useMemo(() => ({ position, duration }), [position, duration]);

  return { controls, progress };
}
