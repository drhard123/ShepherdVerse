import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';

export type SavedVerse = {
  reference: string;
  text: string;
  savedAt?: string;
  emotion?: string;
  translation?: string;
};

const path = `${FileSystem.documentDirectory}reading.json`;
const legacyPath = `${FileSystem.documentDirectory}bookmarks.json`;
let writes = Promise.resolve();
let hydrationError: unknown;

function validBookmarks(value: unknown): SavedVerse[] {
  return Array.isArray(value) ? value.filter((verse): verse is SavedVerse =>
    !!verse && typeof verse.reference === 'string' && typeof verse.text === 'string') : [];
}

const storage: StateStorage = {
  getItem: async (name) => {
    const raw = Platform.OS === 'web'
      ? globalThis.localStorage?.getItem(name) ?? null
      : (await FileSystem.getInfoAsync(path)).exists ? await FileSystem.readAsStringAsync(path) : null;
    const saved = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    const state = saved.state ?? {};
    let bookmarks = validBookmarks(state.bookmarks);

    // Import dev's original bookmarks once, without deleting the backup file.
    // Persist the marker with every change so cleared bookmarks stay cleared.
    if (!state.legacyBookmarksMigrated && Platform.OS !== 'web' && (await FileSystem.getInfoAsync(legacyPath)).exists) {
      const legacy = validBookmarks(JSON.parse(await FileSystem.readAsStringAsync(legacyPath)));
      const byReference = new Map(bookmarks.map(verse => [verse.reference, verse]));
      for (const verse of legacy) {
        const current = byReference.get(verse.reference);
        byReference.set(verse.reference, current ? { ...verse, ...current } : verse);
      }
      bookmarks = [...byReference.values()];
    }
    return JSON.stringify({ ...saved, state: { ...state, bookmarks, legacyBookmarksMigrated: true } });
  },
  setItem: (name, value) => {
    // Serialize writes so a slower, older snapshot cannot replace newer saves.
    writes = writes.catch(() => {}).then(async () => {
      if (Platform.OS === 'web') globalThis.localStorage?.setItem(name, value);
      else await FileSystem.writeAsStringAsync(path, value);
    });
    void writes.catch(error => console.error('Unable to save reading preferences:', error));
    return writes;
  },
  removeItem: async (name) => {
    await writes;
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(name);
    else await FileSystem.deleteAsync(path, { idempotent: true });
  },
};
interface ReadingState {
  bookmarks: SavedVerse[];
  highlights: string[];
  legacyBookmarksMigrated: boolean;
  hydrated: boolean;
  setHydrated: () => void;
  saveBookmark: (verse: SavedVerse) => void;
  removeBookmark: (reference: string) => void;
  clearBookmarks: () => void;
  toggleBookmark: (verse: SavedVerse) => void;
  toggleHighlight: (reference: string) => void;
}

export const useReadingStore = create<ReadingState>()(persist((set, get) => ({
  bookmarks: [],
  highlights: [],
  legacyBookmarksMigrated: true,
  hydrated: false,
  setHydrated: () => set({ hydrated: true }),
  saveBookmark: (verse) => {
    if (!get().hydrated) return;
    set(state => ({ bookmarks: state.bookmarks.some(v => v.reference === verse.reference)
      ? state.bookmarks : [{ ...verse, savedAt: verse.savedAt ?? new Date().toISOString() }, ...state.bookmarks] }));
  },
  removeBookmark: (reference) => {
    if (get().hydrated) set(state => ({ bookmarks: state.bookmarks.filter(v => v.reference !== reference) }));
  },
  clearBookmarks: () => { if (get().hydrated) set({ bookmarks: [] }); },
  toggleBookmark: (verse) => {
    if (get().bookmarks.some(v => v.reference === verse.reference)) get().removeBookmark(verse.reference);
    else get().saveBookmark(verse);
  },
  toggleHighlight: (reference) => {
    if (get().hydrated) set(state => ({ highlights: state.highlights.includes(reference)
      ? state.highlights.filter(v => v !== reference) : [...state.highlights, reference] }));
  },
}), {
  name: 'shepherdverse-reading',
  storage: createJSONStorage(() => storage),
  skipHydration: true,
  partialize: state => ({ bookmarks: state.bookmarks, highlights: state.highlights, legacyBookmarksMigrated: state.legacyBookmarksMigrated }),
  onRehydrateStorage: () => (state, error) => {
    hydrationError = error;
    if (error) console.error('Unable to load saved verses:', error);
    else state?.setHydrated();
  },
}));

const ready = Promise.resolve(useReadingStore.persist.rehydrate());

export async function waitForReadingStore(): Promise<void> {
  await ready;
  if (hydrationError) throw hydrationError;
}

export async function flushReadingStore(): Promise<void> {
  await writes;
}
