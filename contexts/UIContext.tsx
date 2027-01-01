import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';

import { Song } from '@/types/searchSong';

export type Tab = 'home' | 'search' | 'library' | 'profile';

export type Detail =
  | { type: 'artist'; id: string }
  | { type: 'album'; id: string }
  | { type: 'playlist'; url: string }
  | { type: 'localPlaylist'; id: string };

export type Sheet =
  | { type: 'queue' }
  | { type: 'lyrics'; song: Song }
  | { type: 'options'; song: Song }
  | { type: 'addToPlaylist'; song: Song }
  | { type: 'createPlaylist'; song?: Song }
  | { type: 'theme' }
  | { type: 'language' }
  | { type: 'audioQuality' }
  | { type: 'downloadQuality' }
  | { type: 'api' }
  | { type: 'confirm'; title: string; message: string; action: string; onConfirm: () => void };

export interface Toast {
  id: number;
  message: string;
}

interface UIContextType {
  tab: Tab;
  details: Detail[];
  isPlayerOpen: boolean;
  sheet: Sheet | null;
  toastMessage: Toast | null;
  setTab: (tab: Tab) => void;
  openDetail: (detail: Detail) => void;
  goBack: () => void;
  setPlayerOpen: (open: boolean) => void;
  openSheet: (sheet: Sheet) => void;
  closeSheet: () => void;
  toast: (message: string) => void;
}

const UIContext = createContext<UIContextType | null>(null);
const TOAST_MS = 2600;

/** Navigation, sheets and toasts for the single-screen shell. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<Tab>('home');
  const [details, setDetails] = useState<Detail[]>([]);
  const [isPlayerOpen, setPlayerOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [toastMessage, setToastMessage] = useState<Toast | null>(null);

  const setTab = useCallback((next: Tab) => {
    setDetails([]);
    setTabState(next);
  }, []);

  const openDetail = useCallback((detail: Detail) => {
    setSheet(null);
    setPlayerOpen(false);
    setDetails((stack) => [...stack, detail]);
  }, []);

  const goBack = useCallback(() => setDetails((stack) => stack.slice(0, -1)), []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const toast = useCallback((message: string) => setToastMessage({ id: Date.now(), message }), []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Android back: player, then detail stack, then Home, then leave the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isPlayerOpen) setPlayerOpen(false);
      else if (details.length > 0) goBack();
      else if (tab !== 'home') setTab('home');
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [details.length, goBack, isPlayerOpen, setTab, tab]);

  const value = useMemo(
    () => ({
      tab, details, isPlayerOpen, sheet, toastMessage,
      setTab, openDetail, goBack, setPlayerOpen, openSheet: setSheet, closeSheet, toast,
    }),
    [tab, details, isPlayerOpen, sheet, toastMessage, setTab, openDetail, goBack, closeSheet, toast]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ui = useContext(UIContext);
  if (!ui) throw new Error('useUI must be used within a UIProvider');
  return ui;
}
