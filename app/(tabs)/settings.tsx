import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Toast from 'react-native-toast-message';
import { BorderRadius, Spacing, ThemeColors } from '../../constants/theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  registerForPushNotifications,
  scheduleDailyVerseNotification,
  sendTestNotification,
} from '../../services/notificationService';
import { AppSettings, DEFAULT_SETTINGS, loadSettings, saveSettings } from '../../services/settingsService';

import { useThemeStore } from '../../services/themeStore';
import { TRANSLATIONS } from '../../services/translations';
import { clearBookmarks as clearSavedBookmarks } from '../../services/storage';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showTranslations, setShowTranslations] = useState(false);
  const [saved, setSaved] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    loadSettings().then(value => { if (active) setSettings(value); });
    return () => { active = false; };
  }, []));

  const setDark = useThemeStore(state => state.setDark);

  const saveSettingsData = async (updated: AppSettings) => {
    setSettings(updated);
    await saveSettings(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateSetting = async <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    const updated = { ...settings, [key]: value };
    if (key === 'darkMode') setDark(updated.darkMode);
    await saveSettingsData(updated);
    if (key === 'notificationTime' || key === 'notifications' || key === 'verseOfDay') {
      const granted = await registerForPushNotifications();
      if (granted) {
        await scheduleDailyVerseNotification();
      }
    }
  };

  const selectedTranslation = TRANSLATIONS.find(t => t.id === settings.translation) || TRANSLATIONS[0];

  const clearBookmarks = () => {
    Alert.alert(
      'Clear All Bookmarks',
      'Are you sure? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearSavedBookmarks();
              Alert.alert('Done', 'All bookmarks cleared.');
            } catch (e) {
              console.error(e);
            }
          },
        },
      ]
    );
  };

  const handleTestNotification = async () => {
    const granted = await registerForPushNotifications();
    if (granted) {
      await sendTestNotification();
      Toast.show({
        type: 'success',
        text1: '🔔 Test notification sent!',
        text2: 'You will receive it in 5 seconds',
        visibilityTime: 3000,
        position: 'bottom',
      });
    } else {
      Toast.show({
        type: 'error',
        text1: 'Permission denied',
        text2: 'Please allow notifications in your phone settings',
        visibilityTime: 3000,
        position: 'bottom',
      });
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Settings</Text>
        <Text style={styles.bannerSub}>Personalise your ShepherdVerse experience</Text>
      </View>

      {/* Saved indicator */}
      {saved && (
        <View style={styles.savedBanner}>
          <Ionicons name="checkmark-circle" size={16} color="#fff" />
          <Text style={styles.savedText}>Settings saved!</Text>
        </View>
      )}

      {/* Bible Translation */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="book-outline" size={15} color={colors.accent} /> Bible Translation
        </Text>

        <TouchableOpacity
          style={styles.selector}
          onPress={() => setShowTranslations(!showTranslations)}
        >
          <View>
            <Text style={styles.selectorMain}>{selectedTranslation.shortName}</Text>
            <Text style={styles.selectorSub}>{selectedTranslation.name}</Text>
          </View>
          <Ionicons
            name={showTranslations ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {showTranslations && (
          <View style={styles.dropdown}>
            {TRANSLATIONS.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.dropdownItem,
                  settings.translation === t.id && styles.dropdownItemActive,
                ]}
                onPress={() => {
                  updateSetting('translation', t.id);
                  setShowTranslations(false);
                }}
              >
                <View>
                  <Text style={[
                    styles.dropdownItemTitle,
                    settings.translation === t.id && { color: colors.accent },
                  ]}>
                    {t.shortName} — {t.name}
                  </Text>
                  <Text style={styles.dropdownItemSub}>{t.language}</Text>
                </View>
                {settings.translation === t.id && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Font Size */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="text-outline" size={15} color={colors.accent} /> Font Size
        </Text>
        <View style={styles.card}>
          <View style={styles.fontPreviewRow}>
            <Text style={styles.fontLabel}>Preview</Text>
            <Text style={[styles.fontPreview, { fontSize: settings.fontSize }]}>
              &quot;The Lord is my shepherd.&quot;
            </Text>
          </View>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>A</Text>
            <Slider
              style={styles.slider}
              minimumValue={12}
              maximumValue={24}
              step={1}
              value={settings.fontSize}
              minimumTrackTintColor={colors.accent}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.accent}
              onValueChange={(val) => updateSetting('fontSize', val)}
            />
            <Text style={[styles.sliderLabel, { fontSize: 20 }]}>A</Text>
          </View>
          <Text style={styles.fontSizeValue}>Current size: {settings.fontSize}px</Text>
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="notifications-outline" size={15} color={colors.accent} /> Notifications
        </Text>
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleTitle}>Daily Notifications</Text>
              <Text style={styles.toggleSub}>Receive daily Bible reminders</Text>
            </View>
            <Switch
              value={settings.notifications}
              onValueChange={(val) => updateSetting('notifications', val)}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={settings.notifications ? colors.accent : '#f4f3f4'}
            />
          </View>

          <View style={[styles.divider]} />

          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleTitle}>Verse of the Day</Text>
              <Text style={styles.toggleSub}>Morning verse notification</Text>
            </View>
            <Switch
              value={settings.verseOfDay}
              onValueChange={(val) => updateSetting('verseOfDay', val)}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={settings.verseOfDay ? colors.accent : '#f4f3f4'}
            />
          </View>

          {settings.notifications && (
            <>
              <View style={styles.divider} />
              <View style={styles.timeRow}>
                <Text style={styles.toggleTitle}>Notification Time</Text>
                <View style={styles.timeButtons}>
                  {['06:00', '07:00', '08:00', '09:00', '20:00', '21:00'].map(time => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeBtn,
                        settings.notificationTime === time && styles.timeBtnActive,
                      ]}
                      onPress={() => updateSetting('notificationTime', time)}
                    >
                      <Text style={[
                        styles.timeBtnText,
                        settings.notificationTime === time && styles.timeBtnTextActive,
                      ]}>
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.divider} />
                <TouchableOpacity
                  style={styles.testNotifBtn}
                  onPress={handleTestNotification}
                >
                  <Ionicons name="notifications-outline" size={18} color={colors.accent} />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.testNotifTitle}>Send Test Notification</Text>
                    <Text style={styles.testNotifSub}>Receive a test verse in 5 seconds</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Appearance */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="color-palette-outline" size={15} color={colors.accent} /> Appearance
        </Text>
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleTitle}>Dark Mode</Text>
              <Text style={styles.toggleSub}>Easier on the eyes at night</Text>
            </View>
            <Switch
              value={settings.darkMode}
              onValueChange={(val) => updateSetting('darkMode', val)}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={settings.darkMode ? colors.accent : '#f4f3f4'}
            />
          </View>
        </View>
      </View>

      {/* Data */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="server-outline" size={15} color={colors.accent} /> Data
        </Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.dangerRow} onPress={clearBookmarks}>
            <Ionicons name="trash-outline" size={18} color={colors.notification} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.dangerTitle}>Clear All Bookmarks</Text>
              <Text style={styles.dangerSub}>Remove all saved verses</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.dangerRow} onPress={async () => {
            const FileSystem = await import('expo-file-system/legacy');
            await FileSystem.writeAsStringAsync(
              FileSystem.documentDirectory + 'onboarding.json',
              JSON.stringify({ completed: false })
            );
            Alert.alert('Done', 'Restart the app to see onboarding again.');
          }}>
            <Ionicons name="refresh-outline" size={18} color={colors.notification} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.dangerTitle}>Reset Onboarding (Dev)</Text>
              <Text style={styles.dangerSub}>For testing only</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="information-circle-outline" size={15} color={colors.accent} /> About
          </Text>
          <View style={styles.card}>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>App Name</Text>
              <Text style={styles.aboutValue}>ShepherdVerse</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Version</Text>
              <Text style={styles.aboutValue}>1.0.0 (Phase 1)</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Bible API</Text>
              <Text style={styles.aboutValue}>bible-api.com</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Built with</Text>
              <Text style={styles.aboutValue}>React Native + Expo</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.toggleSub}>Bible reading needs internet; saved verses stay on this device. Emotion suggestions are curated verses, with no account, API key, or AI subscription required.</Text>
        </View>
        <View style={{ height: 40 }} />

    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  banner: {
    backgroundColor: colors.primary,
    padding: Spacing.lg,
    paddingTop: 20,
    alignItems: 'center',
  },
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: colors.textLight },
  bannerSub: { fontSize: 13, color: colors.bannerSubtext, marginTop: 4, textAlign: 'center' },
  savedBanner: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 8,
  },
  savedText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  section: { margin: Spacing.md, marginBottom: 0 },
  sectionTitle: {
    fontSize: 14, fontWeight: '600', color: colors.text,
    marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.surface, borderRadius: BorderRadius.lg,
    borderWidth: 0.5, borderColor: colors.border, overflow: 'hidden',
  },
  selector: {
    backgroundColor: colors.surface, borderRadius: BorderRadius.lg,
    borderWidth: 0.5, borderColor: colors.border,
    padding: Spacing.md, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  selectorMain: { fontSize: 16, fontWeight: '700', color: colors.accent },
  selectorSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  dropdown: {
    backgroundColor: colors.surface, borderRadius: BorderRadius.lg,
    borderWidth: 0.5, borderColor: colors.border, marginTop: 6, overflow: 'hidden',
  },
  dropdownItem: {
    padding: Spacing.md, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 0.5, borderBottomColor: colors.border,
  },
  dropdownItemActive: { backgroundColor: colors.verseHighlight },
  dropdownItemTitle: { fontSize: 14, fontWeight: '500', color: colors.text },
  dropdownItemSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  fontPreviewRow: { padding: Spacing.md, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  fontLabel: { fontSize: 11, color: colors.textSecondary, marginBottom: 6, fontWeight: '500' },
  fontPreview: { color: colors.text, fontStyle: 'italic', lineHeight: 28 },
  sliderRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 8,
  },
  sliderLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', width: 20 },
  slider: { flex: 1, marginHorizontal: 8 },
  fontSizeValue: {
    fontSize: 12, color: colors.textSecondary,
    paddingHorizontal: Spacing.md, paddingBottom: 12, textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: Spacing.md,
  },
  toggleTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
  toggleSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  divider: { height: 0.5, backgroundColor: colors.border, marginHorizontal: Spacing.md },
  timeRow: { padding: Spacing.md },
  timeButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  timeBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: BorderRadius.full, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.background,
  },
  timeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeBtnText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  timeBtnTextActive: { color: '#fff' },
  testNotifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  testNotifTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.accent,
  },
  testNotifSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dangerRow: {
    flexDirection: 'row', alignItems: 'center', padding: Spacing.md,
  },
  dangerTitle: { fontSize: 15, fontWeight: '500', color: colors.notification },
  dangerSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  aboutRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: Spacing.md,
  },
  aboutLabel: { fontSize: 14, color: colors.textSecondary },
  aboutValue: { fontSize: 14, fontWeight: '500', color: colors.text },
});
