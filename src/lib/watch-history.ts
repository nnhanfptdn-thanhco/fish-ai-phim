'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

export interface WatchHistoryEntry {
  episodeId: string;
  episodeNumber: number;
  currentTime: number;
  updatedAt: number;
}

const HISTORY_KEY = 'fish_ai_phim_history_v1';
const AUTOPLAY_KEY = 'fish_ai_phim_autoplay_v1';
const LIKES_KEY = 'fish_ai_phim_likes_v1';
const STORAGE_EVENT = 'fish-ai-storage-change';

function subscribeToStorage(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const onStorage = () => callback();
  window.addEventListener('storage', onStorage);
  window.addEventListener(STORAGE_EVENT, onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(STORAGE_EVENT, onStorage);
  };
}

function readRawStorage(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeRawStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function safeParseHistory(raw: string): Record<string, WatchHistoryEntry> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, WatchHistoryEntry>;
    }
    return {};
  } catch {
    return {};
  }
}

function safeParseLikes(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function useAllWatchHistory(): Record<string, WatchHistoryEntry> {
  const raw = useSyncExternalStore(
    subscribeToStorage,
    () => readRawStorage(HISTORY_KEY, '{}'),
    () => '{}'
  );

  return useMemo(() => safeParseHistory(raw), [raw]);
}

export function useWatchHistory(slug: string) {
  const allHistory = useAllWatchHistory();
  const entry = allHistory[slug] ?? null;

  const saveProgress = useCallback(
    (episodeId: string, episodeNumber: number, currentTime: number) => {
      const current = safeParseHistory(readRawStorage(HISTORY_KEY, '{}'));
      const next: Record<string, WatchHistoryEntry> = {
        ...current,
        [slug]: {
          episodeId,
          episodeNumber,
          currentTime: Math.max(0, Math.floor(currentTime)),
          updatedAt: Date.now(),
        },
      };
      writeRawStorage(HISTORY_KEY, JSON.stringify(next));
    },
    [slug]
  );

  return { entry, saveProgress };
}

export function useAutoplayPreference(): [boolean, (value: boolean) => void] {
  const raw = useSyncExternalStore(
    subscribeToStorage,
    () => readRawStorage(AUTOPLAY_KEY, 'true'),
    () => 'true'
  );

  const autoplay = raw !== 'false';

  const setAutoplay = useCallback((value: boolean) => {
    writeRawStorage(AUTOPLAY_KEY, value ? 'true' : 'false');
  }, []);

  return [autoplay, setAutoplay];
}

export function useLikedMovies() {
  const raw = useSyncExternalStore(
    subscribeToStorage,
    () => readRawStorage(LIKES_KEY, '[]'),
    () => '[]'
  );

  const likedIds = useMemo(() => safeParseLikes(raw), [raw]);

  const isLiked = useCallback(
    (movieId: string) => likedIds.includes(movieId),
    [likedIds]
  );

  const setLocalLiked = useCallback((movieId: string, liked: boolean) => {
    const current = safeParseLikes(readRawStorage(LIKES_KEY, '[]'));
    const next = liked
      ? Array.from(new Set([...current, movieId]))
      : current.filter((id) => id !== movieId);
    writeRawStorage(LIKES_KEY, JSON.stringify(next));
  }, []);

  return { isLiked, setLocalLiked };
}
