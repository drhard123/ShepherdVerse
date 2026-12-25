import { useMemo } from 'react';
import { DarkColors, LightColors, ThemeColors } from '../constants/theme';
import { useThemeStore } from '../services/themeStore';

export function useTheme() {
  const dark = useThemeStore(state => state.dark);
  return { dark, colors: dark ? DarkColors : LightColors };
}

/** Builds a screen's styles from the active colors. `createStyles` must be defined outside the component. */
export function useThemedStyles<T>(createStyles: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [createStyles, colors]);
}
