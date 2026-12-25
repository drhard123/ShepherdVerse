import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';
import { loadSettings } from './settingsService';

type ThemeState = {
  dark: boolean;
  load: () => Promise<void>;
  setDark: (dark: boolean) => void;
};

// Mirrors the saved darkMode setting so every screen updates as soon as it changes.
export const useThemeStore = create<ThemeState>()((set, get) => ({
  dark: false,
  load: async () => get().setDark((await loadSettings()).darkMode),
  setDark: dark => {
    set({ dark });
    // Alerts, the keyboard and other system surfaces follow the app theme too.
    if (Platform.OS !== 'web') Appearance.setColorScheme(dark ? 'dark' : 'light');
  },
}));
