import React, { createContext, ReactNode, useContext } from 'react';

import { useAudioPlayerBackground } from '@/hooks/useAudioPlayerBackground';
import { useUI } from './UIContext';

type Player = ReturnType<typeof useAudioPlayerBackground>;

const PlayerContext = createContext<Player['controls'] | null>(null);
const ProgressContext = createContext<Player['progress']>({ position: 0, duration: 0 });

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { toast } = useUI();
  const { controls, progress } = useAudioPlayerBackground({ onError: toast });

  return (
    <PlayerContext.Provider value={controls}>
      <ProgressContext.Provider value={progress}>{children}</ProgressContext.Provider>
    </PlayerContext.Provider>
  );
}

/** Playback state and actions. Does not change while the position ticks. */
export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('usePlayer must be used within a PlayerProvider');
  return player;
}

/** Ticks twice a second. Only use it where the position is drawn. */
export const usePlaybackProgress = () => useContext(ProgressContext);
