import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { DEFAULT_TRANSLATION, supportedTranslation } from './translations';

export type AppSettings = {
  translation: string;
  fontSize: number;
  darkMode: boolean;
  notifications: boolean;
  notificationTime: string;
  verseOfDay: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  translation: DEFAULT_TRANSLATION,
  fontSize: 16,
  darkMode: false,
  notifications: true,
  notificationTime: '08:00',
  verseOfDay: true,
};

const SETTINGS_FILE = FileSystem.documentDirectory + 'settings.json';
const SETTINGS_KEY = 'shepherdverse-settings';
let writes = Promise.resolve();

const parseSettings = (content: string): AppSettings => {
  const settings: AppSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(content) };
  return { ...settings, translation: supportedTranslation(settings.translation) };
};

export const loadSettings = async (): Promise<AppSettings> => {
  try {
    await writes.catch(() => {});
    if (Platform.OS === 'web') {
      const content = globalThis.localStorage?.getItem(SETTINGS_KEY);
      return content ? parseSettings(content) : { ...DEFAULT_SETTINGS };
    }
    const info = await FileSystem.getInfoAsync(SETTINGS_FILE);
    if (info.exists) {
      const content = await FileSystem.readAsStringAsync(SETTINGS_FILE);
      return parseSettings(content);
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  const content = JSON.stringify(settings);
  writes = writes.catch(() => {}).then(async () => {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(SETTINGS_KEY, content);
    else await FileSystem.writeAsStringAsync(SETTINGS_FILE, content);
  });
  try {
    await writes;
  } catch (e) {
    console.error('saveSettings error:', e);
  }
};
