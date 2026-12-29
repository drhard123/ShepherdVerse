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
import { DivineHeader } from '../../components/DivineHeader';
import { Ornament } from '../../components/Ornament';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../../constants/theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { getDailyVerse, VerseData } from '../../services/bibleApi';
import { getUserName } from '../../services/onboardingService';
import { displayReference } from '../../services/references';
import { loadSettings } from '../../services/settingsService';
import { shareVerse } from '../../services/shareVerse';
import { isMalayalam } from '../../services/translations';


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
    <View style={styles.container}>
      <DivineHeader
        overline={today}
        title={userName ? `Peace be with you, ${userName}` : 'Peace be with you'}
        subtitle="Voice of God • Word of Life"
      />
      <ScrollView showsVerticalScrollIndicator={false}>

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
            <View style={styles.verseFrame} pointerEvents="none" />
            <Ornament />
            <Text style={[styles.verseText, isMalayalam(translation) && styles.verseMalayalam]}>&ldquo;{verse.text.trim()}&rdquo;</Text>
            <Text style={styles.verseRef}>{displayReference(verse.reference, translation)}</Text>
            <View style={styles.verseActions}>
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={() => shareVerse(verse.text, verse.reference, translation)}
              >
                <Ionicons name="share-social-outline" size={16} color={colors.accent} />
                <Text style={styles.shareBtnText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={() => router.push({ pathname: '/sharecard', params: { verseText: verse.text.trim(), verseRef: verse.reference, translation } })}
              >
                <Ionicons name="image-outline" size={16} color={colors.accent} />
                <Text style={styles.shareBtnText}>Create card</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.verseCard}>
            <Text style={styles.verseText}>Unable to load today&apos;s verse. Check your internet connection.</Text>
            <TouchableOpacity style={[styles.shareBtn, { marginTop: 16 }]} onPress={loadDailyVerse}><Text style={styles.shareBtnText}>Retry</Text></TouchableOpacity>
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

      <Ornament style={{ marginTop: Spacing.lg }} />
      <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  // A second fine line inside the edge, like an illuminated page.
  verseFrame: {
    position: 'absolute', top: 6, left: 6, right: 6, bottom: 6,
    borderWidth: 1, borderColor: colors.verseBorder, borderRadius: 18,
  },
  verseText: {
    fontFamily: Fonts?.serif, fontSize: 19, lineHeight: 31, fontStyle: 'italic',
    color: colors.text, textAlign: 'center', marginTop: 16,
  },
  verseMalayalam: { fontStyle: 'normal', fontSize: 18, lineHeight: 33 },
  verseRef: { fontFamily: Fonts?.serif, fontSize: 15, lineHeight: 24, fontWeight: '700', color: colors.accent, marginTop: 14 },
  verseActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 16 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  shareBtnText: { fontSize: 13, color: colors.accent, fontWeight: '500' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  quickItem: {
    width: '48.5%',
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
