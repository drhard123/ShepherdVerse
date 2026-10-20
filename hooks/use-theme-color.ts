import { Colors } from '../constants/theme';
import { useColorScheme } from './use-color-scheme';

type ColorName = Exclude<keyof typeof Colors, 'dark'>;
export function useThemeColor(props: { light?: string; dark?: string }, colorName: ColorName) {
  const theme = useColorScheme() ?? 'light';
  const override = props[theme];
  if (override) return override;
  if (theme === 'dark' && colorName in Colors.dark) {
    return Colors.dark[colorName as keyof typeof Colors.dark];
  }
  return Colors[colorName];
}
