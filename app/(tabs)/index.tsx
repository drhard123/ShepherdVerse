import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BorderRadius, Spacing, ThemeColors, Typography } from '../../constants/theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { getDailyVerse, VerseData } from '../../services/bibleApi';
import { getUserName } from '../../services/onboardingService';
import { loadSettings } from '../../services/settingsService';
import { shareVerse } from '../../services/shareVerse';


type QuickItem = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  color: string;
  darkColor: string;
  route: Href;
};

const QUICK_ITEMS: QuickItem[] = [
  { icon: 'book-outline', label: 'Read Bible', color: '#2C5F2E', darkColor: '#86C98A', route: '/bible' },
  { icon: 'bookmark-outline', label: 'Saved Verses', color: '#1565C0', darkColor: '#7DB5F5', route: '/bookmarks' },
  { icon: 'image-outline', label: 'Create Card', color: '#6A1B9A', darkColor: '#CF9BEF', route: '/share' },
  { icon: 'heart-outline', label: 'Emotions', color: '#E65100', darkColor: '#FFA366', route: '/emotions' },
];

export default function HomeScreen() {
  const { colors, dark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const requestId = useRef(0);
  const [verse, setVerse] = useState<VerseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [userName, setUserName] = useState<string | null>(null);
  const [translation, setTranslation] = useState('web');

  const loadDailyVerse = useCallback(async (): Promise<void> => {
    const id = ++requestId.current;
    setLoading(true);
    const s = await loadSettings();
    const data = await getDailyVerse(s.translation);
    if (id !== requestId.current) return;
    setTranslation(s.translation);
    setVerse(data);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadDailyVerse();
    void getUserName().then(name => { if (active) setUserName(name); });
    return () => { active = false; requestId.current += 1; };
  }, [loadDailyVerse]));

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header Banner */}
      <View style={styles.banner}>
        <Text style={styles.appName}>ShepherdVerse</Text>
        <Text style={styles.tagline}>
          {userName ? `Welcome, ${userName}` : 'Voice of God • Word of Life'}
        </Text>
        <Text style={styles.dateText}>{today}</Text>
      </View>

      {/* Daily Verse Card */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="sunny" size={18} color={colors.secondary} />
          <Text style={styles.sectionTitle}>Verse of the Day</Text>
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={styles.loadingText}>Loading today&apos;s verse...</Text>
          </View>
        ) : verse ? (
          <View style={styles.verseCard}>
            <Text style={styles.verseText}>&ldquo;{verse.text.trim()}&rdquo;</Text>
            <Text style={styles.verseRef}>{verse.reference}</Text>
            <TouchableOpacity
              style={styles.shareBtn}
              onPress={() => shareVerse(verse.text, verse.reference, translation)}
            >
              <Ionicons name="share-social-outline" size={16} color={colors.accent} />
              <Text style={styles.shareBtnText}>Share this verse</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.verseCard}>
            <Text style={styles.verseText}>Unable to load today&apos;s verse. Check your internet connection.</Text>
            <TouchableOpacity style={styles.shareBtn} onPress={loadDailyVerse}><Text style={styles.shareBtnText}>Retry</Text></TouchableOpacity>
          </View>
        )}
      </View>

      {/* Quick Access */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.quickGrid}>
          {QUICK_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.quickItem}
              onPress={() => router.push(item.route)}
            >
              <View style={[styles.quickIcon, { backgroundColor: (dark ? item.darkColor : item.color) + '18' }]}>
                <Ionicons name={item.icon} size={26} color={dark ? item.darkColor : item.color} />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Reading Plans */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reading Plans</Text>
        <View style={styles.planCard}>
          <Ionicons name="calendar-outline" size={32} color={colors.accent} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.planTitle}>30-Day New Testament</Text>
            <Text style={styles.planSub}>Coming in Phase 2 · Stay tuned!</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </View>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  banner: {
    backgroundColor: colors.primary,
    padding: Spacing.lg,
    paddingTop: 40,
    alignItems: 'center',
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textLight,
    letterSpacing: 1,
  },
  tagline: { fontSize: 13, color: colors.bannerSubtext, marginTop: 4 },
  dateText: { fontSize: 12, color: colors.bannerSubtext, marginTop: 8 },
  section: { margin: Spacing.md, marginBottom: 0 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  loadingCard: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: 32,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  loadingText: { marginTop: 10, color: colors.textSecondary, fontSize: 14 },
  verseCard: {
    backgroundColor: colors.verseHighlight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 0.5,
    borderColor: colors.verseBorder,
  },
  verseText: { ...Typography.verse, color: colors.text },
  verseRef: {
    ...Typography.reference,
    color: colors.accent,
    marginTop: 12,
    textAlign: 'right',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 0.5,
    borderColor: colors.accent,
  },
  shareBtnText: { fontSize: 13, color: colors.accent, fontWeight: '500' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickItem: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  quickIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel: { fontSize: 13, fontWeight: '500', color: colors.text },
  planCard: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  planTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  planSub: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
});
