import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
    Dimensions,
    Image,
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BibleChooser } from '../components/BibleChooser';
import { Ornament } from '../components/Ornament';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import {
    registerForPushNotifications,
    scheduleDailyVerseNotification,
} from '../services/notificationService';
import { completeOnboarding } from '../services/onboardingService';
import { AppSettings, loadSettings, saveSettings } from '../services/settingsService';
import { DEFAULT_TRANSLATION } from '../services/translations';

const { width } = Dimensions.get('window');
const GOLD = '#F3D27C';

const NOTIF_TIMES = [
  { label: 'Early Morning', time: '06:00', icon: 'partly-sunny-outline' as const },
  { label: 'Morning', time: '08:00', icon: 'sunny-outline' as const },
  { label: 'Evening', time: '19:00', icon: 'cloudy-night-outline' as const },
  { label: 'Night', time: '21:00', icon: 'moon-outline' as const },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [selectedTranslation, setSelectedTranslation] = useState(DEFAULT_TRANSLATION);
  const [selectedTime, setSelectedTime] = useState('08:00');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const totalSteps = 4;

  const goNext = () => {
    if (step < totalSteps - 1) {
      setStep(step + 1);
    } else {
      finishOnboarding();
    }
  };

  const goBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const finishOnboarding = async () => {
    const settings: AppSettings = {
      ...(await loadSettings()),
      translation: selectedTranslation,
      notifications: notificationsEnabled,
      notificationTime: selectedTime,
    };
    await saveSettings(settings);
    await completeOnboarding(name.trim() || 'Friend');

    if (notificationsEnabled) {
      const granted = await registerForPushNotifications();
      if (granted) {
        await scheduleDailyVerseNotification();
      }
    }

    router.replace('/(tabs)');
  };

  const canProceed = () => {
    if (step === 1) return name.trim().length > 0;
    return true;
  };

  return (
    <View style={styles.container}>
    <StatusBar style="light" />
    <View style={StyleSheet.absoluteFill}>
      <Image source={require('../assets/divine/dawn.jpg')} style={styles.artwork} resizeMode="cover" fadeDuration={0} />
    </View>
    {/* Edge-to-edge screens are not resized for the keyboard, so make room for it here.
        Only the name step has a keyboard; left on, a gap would stay below the buttons after it closes. */}
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" enabled={step === 1}>
      {/* Progress dots */}
      <View style={[styles.progressRow, { paddingTop: insets.top + 20 }]}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i === step && styles.progressDotActive,
              i < step && styles.progressDotDone,
            ]}
          />
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Step 0 — Welcome */}
        {step === 0 && (
          <View style={styles.stepContainer}>
            <View style={styles.halo}>
              <View style={styles.haloInner}>
                <Ionicons name="book" size={46} color={GOLD} />
              </View>
            </View>
            <Text style={styles.welcomeTitle}>Welcome to{'\n'}ShepherdVerse</Text>
            <Ornament color={GOLD} style={styles.ornament} />
            <Text style={styles.welcomeSubtitle}>
              Voice of God • Word of Life
            </Text>
            <Text style={styles.welcomeDescription}>
              Read God&apos;s word in your language, find comfort for any emotion,
              and share His promises with the world.
            </Text>
          </View>
        )}

        {/* Step 1 — Name */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Ionicons name="person-circle-outline" size={44} color={GOLD} />
            <Text style={styles.stepTitle}>What&apos;s your name?</Text>
            <Ornament color={GOLD} style={styles.ornament} />
            <Text style={styles.stepSubtitle}>
              We&apos;ll personalise your daily verse experience
            </Text>
            <TextInput
              style={styles.nameInput}
              placeholder="Enter your name"
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={30}
            />
          </View>
        )}

        {/* Step 2 — Translation */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Ionicons name="book-outline" size={44} color={GOLD} />
            <Text style={styles.stepTitle}>Choose your Bible</Text>
            <Ornament color={GOLD} style={styles.ornament} />
            <Text style={styles.stepSubtitle}>
              Read God&apos;s word in the language of your heart.{'\n'}You can change this anytime in Settings.
            </Text>
            <BibleChooser value={selectedTranslation} onChange={setSelectedTranslation} />
          </View>
        )}

        {/* Step 3 — Notifications */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Ionicons name="notifications-outline" size={44} color={GOLD} />
            <Text style={styles.stepTitle}>Daily Verse Reminder</Text>
            <Ornament color={GOLD} style={styles.ornament} />
            <Text style={styles.stepSubtitle}>
              Hi {name || 'Friend'}, when would you like to receive God&apos;s word?
            </Text>

            <View style={styles.timeGrid}>
              {NOTIF_TIMES.map((t) => (
                <TouchableOpacity
                  key={t.time}
                  style={[
                    styles.timeCard,
                    selectedTime === t.time && styles.timeCardActive,
                  ]}
                  onPress={() => {
                    setSelectedTime(t.time);
                    setNotificationsEnabled(true);
                  }}
                >
                  <Ionicons
                    name={t.icon}
                    size={28}
                    color={selectedTime === t.time ? colors.accent : colors.textSecondary}
                  />
                  <Text style={[
                    styles.timeCardLabel,
                    selectedTime === t.time && { color: colors.accent, fontWeight: '700' },
                  ]}>
                    {t.label}
                  </Text>
                  <Text style={styles.timeCardTime}>{t.time}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.skipNotifBtn}
              onPress={() => setNotificationsEnabled(false)}
            >
              <Text style={[
                styles.skipNotifText,
                !notificationsEnabled && styles.skipNotifTextActive,
              ]}>
                {notificationsEnabled ? "I don't want daily reminders" : "✓ Reminders disabled — tap to enable"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={[styles.bottomNav, { paddingBottom: Spacing.lg + insets.bottom }]}>
        {step > 0 ? (
          <TouchableOpacity style={styles.backNavBtn} onPress={goBack}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            <Text style={styles.backNavText}>Back</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        <TouchableOpacity
          style={[styles.nextBtn, !canProceed() && styles.nextBtnDisabled]}
          onPress={goNext}
          disabled={!canProceed()}
        >
          <Text style={[styles.nextBtnText, !canProceed() && { color: '#D5DDD3' }]}>
            {step === totalSteps - 1 ? 'Start Reading' : 'Continue'}
          </Text>
          <Ionicons name="chevron-forward" size={20} color={canProceed() ? GOLD : '#D5DDD3'} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12362A' },
  artwork: { width: '100%', height: '100%' },
  ornament: { marginTop: 14 },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 20,
  },
  progressDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressDotActive: {
    width: 24, backgroundColor: GOLD,
  },
  progressDotDone: {
    backgroundColor: 'rgba(243,210,124,0.65)',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: 20,
  },
  stepContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 20,
  },
  // Rings of light around the open Bible.
  halo: {
    width: 148, height: 148, borderRadius: 74, borderWidth: 1, borderColor: 'rgba(243,210,124,0.4)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  haloInner: {
    width: 112, height: 112, borderRadius: 56, borderWidth: 1.5, borderColor: GOLD,
    backgroundColor: 'rgba(243,210,124,0.14)', alignItems: 'center', justifyContent: 'center',
  },
  welcomeTitle: {
    fontFamily: Fonts?.serif, fontSize: 32, fontWeight: 'bold', color: '#FFFFFF',
    textAlign: 'center', lineHeight: 42,
  },
  welcomeSubtitle: {
    fontSize: 15, color: GOLD, fontWeight: '600',
    marginTop: 14, letterSpacing: 0.5,
  },
  welcomeDescription: {
    fontSize: 16, color: '#E9F1E6', textAlign: 'center',
    marginTop: 16, lineHeight: 25, paddingHorizontal: 10,
  },
  stepTitle: {
    fontFamily: Fonts?.serif, fontSize: 26, fontWeight: 'bold', color: '#FFFFFF',
    textAlign: 'center', marginTop: 12,
  },
  stepSubtitle: {
    fontSize: 15, lineHeight: 22, color: '#E9F1E6', textAlign: 'center',
    marginTop: 12, marginBottom: 24, paddingHorizontal: 10,
  },
  nameInput: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    padding: 16,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
  },
  timeGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 12, width: '100%', justifyContent: 'center',
  },
  timeCard: {
    width: (width - Spacing.lg * 2 - 12) / 2,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: Spacing.md,
    alignItems: 'center',
  },
  timeCardActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.verseHighlight,
  },
  timeCardLabel: {
    fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 8,
  },
  timeCardTime: {
    fontSize: 12, color: colors.textSecondary, marginTop: 4,
  },
  skipNotifBtn: {
    marginTop: 16, paddingVertical: 12, paddingHorizontal: 20,
    backgroundColor: colors.surface, borderRadius: BorderRadius.full,
  },
  skipNotifText: {
    fontSize: 14, color: colors.textSecondary,
  },
  skipNotifTextActive: {
    color: colors.accent, fontWeight: '600',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  backNavBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 2,
    paddingVertical: 10, paddingLeft: 10, paddingRight: 18,
    backgroundColor: 'rgba(8,24,14,0.6)', borderRadius: BorderRadius.full,
  },
  backNavText: { fontSize: 15, color: '#FFFFFF', fontWeight: '500' },
  nextBtn: {
    backgroundColor: '#17391B',
    borderWidth: 1.5,
    borderColor: GOLD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
  },
  nextBtnDisabled: {
    backgroundColor: '#3A5140',
    borderColor: '#3A5140',
  },
  nextBtnText: { color: GOLD, fontSize: 16, fontWeight: '700' },
});
