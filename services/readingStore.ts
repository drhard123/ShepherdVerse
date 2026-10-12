import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';

export type SavedVerse = { reference: string; text: string };
const path = `${FileSystem.documentDirectory}reading.json`;
// Serialize writes so rapid taps cannot save an older snapshot last.
let writes = Promise.resolve();
const storage: StateStorage = {
  getItem: async (name) => {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(name) ?? null;
    return (await FileSystem.getInfoAsync(path)).exists ? FileSystem.readAsStringAsync(path) : null;
  },
  setItem: (name, value) => {
    if (Platform.OS === 'web') { globalThis.localStorage?.setItem(name, value); return; }
    writes = writes.catch(() => {}).then(() => FileSystem.writeAsStringAsync(path, value));
    return writes;
  },
  removeItem: async (name) => {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(name);
    else await FileSystem.deleteAsync(path, { idempotent: true });
  },
};
interface ReadingState {
  bookmarks: SavedVerse[];
  highlights: string[];
  fontSize: number;
  toggleBookmark: (verse: SavedVerse) => void;
  toggleHighlight: (reference: string) => void;
  cycleFontSize: () => void;
}
export const useReadingStore = create<ReadingState>()(persist((set) => ({
  bookmarks: [], highlights: [], fontSize: 16,
  toggleBookmark: (verse) => set((state) => ({ bookmarks: state.bookmarks.some(v => v.reference === verse.reference) ? state.bookmarks.filter(v => v.reference !== verse.reference) : [...state.bookmarks, verse] })),
  toggleHighlight: (reference) => set((state) => ({ highlights: state.highlights.includes(reference) ? state.highlights.filter(v => v !== reference) : [...state.highlights, reference] })),
  cycleFontSize: () => set((state) => ({ fontSize: state.fontSize >= 24 ? 16 : state.fontSize + 2 })),
}), { name: 'shepherdverse-reading', storage: createJSONStorage(() => storage) }));
