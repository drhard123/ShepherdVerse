import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { Ornament } from '../components/Ornament';
import { VerseCard } from '../components/VerseCard';
import { CARD_TEMPLATES } from '../constants/cardTemplates';
import { findEmotion, isHeavy } from '../constants/emotions';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { getReference } from '../services/bibleApi';
import { useReadingStore } from '../services/readingStore';
import { displayReference } from '../services/references';
import { loadSettings } from '../services/settingsService';
import { shareVerse } from '../services/shareVerse';

type LoadedVerse = { reference: string; text: string; translation: string; book: string; chapter: number };
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PRAYER = 'prayer';

export default function EmotionScreen() {
  const { colors, dark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const emotion = findEmotion(id);
  const template = CARD_TEMPLATES.find(item => item.id === emotion.template) ?? CARD_TEMPLATES[0];
  const pages = [...emotion.verses, PRAYER];

  const { bookmarks, toggleBookmark, hydrated } = useReadingStore();
  const [index, setIndex] = useState(0);
  // A missing entry is still loading; null means it could not be loaded.
  const [verses, setVerses] = useState<Record<string, LoadedVerse | null>>({});
  const focused = useIsFocused();
  const list = useRef<FlatList<string>>(null);
  const mounted = useRef(true);

  const loadVerse = useCallback(async (query: string) => {
    setVerses(({ [query]: _, ...rest }) => rest);
    const { translation } = await loadSettings();
    const data = await getReference(query, translation);
    if (!mounted.current) return;
    setVerses(current => ({
      ...current,
      [query]: data && {
        reference: data.reference,
        text: data.text.replace(/\s+/g, ' ').trim(),
        translation,
        book: data.verses[0].book_name,
        chapter: data.verses[0].chapter,
      },
    }));
  }, []);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    // One at a time, in reading order: each verse appears as soon as it arrives.
    void (async () => {
      for (const query of emotion.verses) {
        if (!active) return;
        await loadVerse(query);
      }
    })();
    return () => { active = false; mounted.current = false; };
  }, [emotion, loadVerse]);

  const goTo = (next: number) => {
    const target = Math.max(0, Math.min(pages.length - 1, next));
    setIndex(target);
    list.current?.scrollToIndex({ index: target, animated: true });
  };
  const close = () => router.canGoBack() ? router.back() : router.replace('/(tabs)/emotions');

  const onPrayer = index === pages.length - 1;
  const verse = verses[pages[index]];
  const saved = !!verse && bookmarks.some(item => item.reference === verse.reference);

  const toggleSaved = () => {
    if (!verse) return;
    toggleBookmark({ reference: verse.reference, text: verse.text, translation: verse.translation, emotion: emotion.topic });
    Toast.show({
      type: saved ? 'info' : 'success',
      text1: saved ? 'Bookmark removed' : 'Verse saved!',
      text2: displayReference(verse.reference, verse.translation),
      visibilityTime: 2000,
      position: 'bottom',
    });
  };

  const actions: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }[] = [
    { icon: saved ? 'bookmark' : 'bookmark-outline', label: saved ? 'Saved' : 'Save', onPress: toggleSaved, disabled: !hydrated },
    { icon: 'book-outline', label: 'Read chapter', onPress: () => verse && router.push({ pathname: '/reader', params: { book: verse.book, chapter: String(verse.chapter) } }) },
    { icon: 'image-outline', label: 'Create card', onPress: () => verse && router.push({ pathname: '/sharecard', params: { verseText: verse.text, verseRef: verse.reference, translation: verse.translation, template: template.id } }) },
    { icon: 'share-outline', label: 'Share', onPress: () => verse && void shareVerse(verse.text, verse.reference, verse.translation) },
  ];

  const renderPage = ({ item }: { item: string }) => {
    const loaded = verses[item];
    return (
      <ScrollView style={{ width }} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        {item === PRAYER ? (
          <View style={styles.prayerCard}>
            <Text style={styles.prayerEmoji}>🙏</Text>
            <Text style={styles.prayerTitle}>A moment to pray</Text>
            <Ornament style={{ marginTop: 12 }} />
            <Text style={styles.prayerText}>{emotion.prayer}</Text>
            {isHeavy(emotion.id) && (
              <Text style={styles.support}>
                If this feels too heavy to carry alone, please talk to someone you trust. If you are in danger, contact your local emergency or crisis line.
              </Text>
            )}
          </View>
        ) : loaded ? (
          <VerseCard template={template} text={loaded.text} reference={loaded.reference} translation={loaded.translation} />
        ) : (
          <View style={[styles.placeholder, { height: Math.min(width - Spacing.md * 2, 480) * 1.25 }]}>
            {loaded === null ? (
              <>
                <Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />
                <Text style={styles.placeholderText}>This verse could not load. Check your internet connection.</Text>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => loadVerse(item)}>
                  <Text style={styles.secondaryText}>Try again</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color={colors.accent} />
                <Text style={styles.placeholderText}>Finding a verse for you...</Text>
              </>
            )}
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Screens opened from here have a green header and need the default light icons back. */}
      {focused && <StatusBar style={dark ? 'light' : 'dark'} />}
      <View style={styles.progress} accessibilityLabel={`Step ${index + 1} of ${pages.length}`}>
        {pages.map((page, i) => <View key={page} style={[styles.segment, i <= index && styles.segmentDone]} />)}
      </View>
      <View style={styles.header}>
        <TouchableOpacity onPress={close} style={styles.backBtn} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>{emotion.emoji}  {emotion.title}</Text>
          <Text style={styles.comfort}>{emotion.comfort}</Text>
        </View>
      </View>

      <FlatList
        ref={list}
        data={pages}
        keyExtractor={item => item}
        renderItem={renderPage}
        extraData={verses}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={event => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
      />

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <View style={styles.pager}>
          <TouchableOpacity style={[styles.pagerBtn, index === 0 && styles.disabled]} disabled={index === 0} onPress={() => goTo(index - 1)} accessibilityLabel="Previous">
            <Ionicons name="chevron-back" size={22} color={colors.accent} />
          </TouchableOpacity>
          <Text style={styles.pagerText}>{onPrayer ? 'Closing prayer' : `Verse ${index + 1} of ${emotion.verses.length}`}</Text>
          <TouchableOpacity style={[styles.pagerBtn, onPrayer && styles.disabled]} disabled={onPrayer} onPress={() => goTo(index + 1)} accessibilityLabel="Next">
            <Ionicons name="chevron-forward" size={22} color={colors.accent} />
          </TouchableOpacity>
        </View>
        {onPrayer ? (
          <View style={styles.finish}>
            <TouchableOpacity style={[styles.secondaryBtn, styles.finishBtn]} onPress={() => goTo(0)}>
              <Text style={styles.secondaryText}>Read again</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, styles.finishBtn]} onPress={close}>
              <Text style={styles.primaryText}>Amen</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actions}>
            {actions.map(action => {
              const disabled = !verse || action.disabled;
              return (
                <TouchableOpacity key={action.icon} style={[styles.action, disabled && styles.disabled]} disabled={disabled} onPress={action.onPress} accessibilityRole="button">
                  <Ionicons name={action.icon} size={22} color={colors.accent} />
                  <Text style={styles.actionText}>{action.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  progress: { flexDirection: 'row', gap: 5, paddingHorizontal: Spacing.md, paddingTop: 10 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  segmentDone: { backgroundColor: colors.accent },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 12 },
  backBtn: { padding: 6, marginLeft: -6, marginRight: 8 },
  headerText: { flex: 1 },
  title: { fontFamily: Fonts?.serif, fontSize: 19, fontWeight: 'bold', color: colors.text },
  comfort: { fontSize: 14, color: colors.textSecondary, marginTop: 3 },
  page: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: Spacing.md, paddingVertical: 4 },
  placeholder: {
    alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 14,
    backgroundColor: colors.surface, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: colors.border,
  },
  placeholderText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  prayerCard: {
    alignItems: 'center', padding: Spacing.lg, paddingVertical: Spacing.xl,
    backgroundColor: colors.verseHighlight, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: colors.verseBorder,
  },
  prayerEmoji: { fontSize: 40 },
  prayerTitle: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginTop: 12 },
  prayerText: { fontFamily: Fonts?.serif, fontSize: 21, lineHeight: 33, fontStyle: 'italic', color: colors.text, textAlign: 'center', marginTop: 14 },
  support: {
    fontSize: 13, lineHeight: 20, color: colors.textSecondary, textAlign: 'center',
    marginTop: Spacing.lg, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: colors.verseBorder,
  },
  footer: { paddingHorizontal: Spacing.md, paddingTop: 4 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  pagerBtn: { padding: 10 },
  pagerText: { minWidth: 110, fontSize: 14, fontWeight: '500', color: colors.textSecondary, textAlign: 'center' },
  actions: {
    flexDirection: 'row', backgroundColor: colors.surface, borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: colors.border, minHeight: 64,
  },
  action: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 4 },
  actionText: { fontSize: 12, fontWeight: '500', color: colors.text },
  disabled: { opacity: 0.35 },
  finish: { flexDirection: 'row', gap: 10, minHeight: 64, alignItems: 'center' },
  finishBtn: { flex: 1 },
  primaryBtn: { backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.primary, borderRadius: BorderRadius.full, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center' },
  primaryText: { fontSize: 15, fontWeight: '600', color: colors.textLight },
  secondaryBtn: { borderWidth: 1, borderColor: colors.accent, borderRadius: BorderRadius.full, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '600', color: colors.accent },
});
