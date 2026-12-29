import { Platform } from 'react-native';

// ShepherdVerse brand colors.
// `primary` fills areas that carry light text; `accent` is the same green for text, icons and outlines.
export const LightColors = {
  primary: '#2C5F2E',
  primaryLight: '#4A8C4D',
  accent: '#2C5F2E',
  secondary: '#D4AF37',
  background: '#FAFAF7',
  surface: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textLight: '#FFFFFF',
  bannerSubtext: '#A8D5AA',
  border: '#E8E8E0',
  verseHighlight: '#FFF8E7',
  verseBorder: '#E8D5A0',
  oldTestament: '#EBF5EC',
  newTestament: '#EEF2FF',
  notification: '#C8102E',
};

export type ThemeColors = typeof LightColors;

export const DarkColors: ThemeColors = {
  primary: '#1F4A22',
  primaryLight: '#3B7A3F',
  accent: '#86C98A',
  secondary: '#E0BE55',
  background: '#111411',
  surface: '#1C201C',
  text: '#ECEFEA',
  textSecondary: '#A3ABA2',
  textLight: '#FFFFFF',
  bannerSubtext: '#A8D5AA',
  border: '#323832',
  verseHighlight: '#2B2714',
  verseBorder: '#574C22',
  oldTestament: '#1B2A1D',
  newTestament: '#1D2338',
  notification: '#FF7B85',
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
});

export const Typography = {
  heading1: { fontSize: 28, fontWeight: '700' as const },
  heading2: { fontSize: 22, fontWeight: '600' as const },
  heading3: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 26 },
  verse: { fontSize: 17, lineHeight: 28, fontStyle: 'italic' as const },
  caption: { fontSize: 13, lineHeight: 18 },
  reference: { fontSize: 14, fontWeight: '600' as const },
};

export const Spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32,
};

export const BorderRadius = {
  sm: 8, md: 12, lg: 16, xl: 24, full: 999,
};