import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRootNavigationState, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import Toast from 'react-native-toast-message';
import { useTheme } from '../hooks/useTheme';
import {
  registerForPushNotifications,
  scheduleDailyVerseNotification,
} from '../services/notificationService';
import { hasCompletedOnboarding } from '../services/onboardingService';
import { useThemeStore } from '../services/themeStore';

// Keep the splash screen up until the saved theme is known, so dark mode never starts with a white flash.
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { colors, dark } = useTheme();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const [checkedOnboarding, setCheckedOnboarding] = useState(false);

  const loadTheme = useThemeStore(state => state.load);
  useEffect(() => {
    void loadTheme().finally(() => SplashScreen.hideAsync().catch(() => {}));
  }, [loadTheme]);

  const navigationTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: colors.accent, background: colors.background, card: colors.surface, text: colors.text, border: colors.border },
    };
  }, [dark, colors]);

  useEffect(() => {
    const setupNotifications = async () => {
      const granted = await registerForPushNotifications();
      if (granted) await scheduleDailyVerseNotification();
    };
    void setupNotifications();
  }, []);

  useEffect(() => {
    if (!navigationState?.key || checkedOnboarding) return;
    let active = true;
    void hasCompletedOnboarding().then(completed => {
      if (!active) return;
      setCheckedOnboarding(true);
      if (!completed) router.replace('/onboarding');
    });
    return () => { active = false; };
  }, [navigationState?.key, checkedOnboarding, router]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="light" backgroundColor={colors.primary} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.textLight,
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="reader" options={{ headerShown: false }} />
        <Stack.Screen name="emotion" options={{ headerShown: false }} />
        <Stack.Screen name="bookmarks" options={{ headerShown: false }} />
        <Stack.Screen name="sharecard" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack>
      <Toast />
    </ThemeProvider>
  );
}
