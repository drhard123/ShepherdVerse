import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { DivineHeader } from '../components/DivineHeader';
import { Ornament } from '../components/Ornament';
import { BOOK_CHAPTERS } from '../constants/BibleBooks';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { getChapter, VerseData } from '../services/bibleApi';
import { useReadingStore } from '../services/readingStore';
import { displayBook, displayReference } from '../services/references';
import { AppSettings, loadSettings, saveSettings } from '../services/settingsService';
import { shareVerse } from '../services/shareVerse';
import { isMalayalam } from '../services/translations';

type Verse = VerseData['verses'][number];

export default function ReaderScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { book, chapter } = useLocalSearchParams<{ book: string; chapter: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bookName = book && Object.prototype.hasOwnProperty.call(BOOK_CHAPTERS, book) ? book : 'John';
  const maxChapter = BOOK_CHAPTERS[bookName];
  const initialChapter = Math.max(1, Math.min(maxChapter, Math.floor(Number(chapter)) || 1));
  const { bookmarks, highlights, hydrated, toggleBookmark, toggleHighlight } = useReadingStore();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [currentChapter, setCurrentChapter] = useState(initialChapter);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const fontSize = settings?.fontSize ?? 16;
  const translation = settings?.translation;
  const bookTitle = displayBook(bookName, translation);
  // Malayalam letters stack above and below the line and need more room.
  const lineHeight = fontSize * (isMalayalam(translation) ? 1.85 : 1.6);

  useFocusEffect(useCallback(() => {
    let active = true;
    loadSettings().then(value => { if (active) setSettings(value); });
    return () => { active = false; };
  }, []));

  useEffect(() => { setCurrentChapter(initialChapter); }, [bookName, initialChapter]);

  useEffect(() => {
    if (!translation) return;
    let active = true;
    setLoading(true);
    setError(false);
    setVerses([]);
    getChapter(bookName, currentChapter, translation).then(data => {
      if (!active) return;
      setVerses(data?.verses ?? []);
      setError(!data || !data.verses.length);
      setLoading(false);
    }).catch(() => {
      if (active) { setError(true); setLoading(false); }
    });
    return () => { active = false; };
  }, [bookName, currentChapter, translation, retry]);

  const cycleFontSize = () => {
    if (!settings) return;
    const updated = { ...settings, fontSize: settings.fontSize >= 24 ? 16 : Math.min(24, settings.fontSize + 2) };
    setSettings(updated);
    void saveSettings(updated);
  };

  const renderVerse = ({ item }: { item: Verse }) => {
    const reference = `${bookName} ${currentChapter}:${item.verse}`;
    const isBookmarked = bookmarks.some(verse => verse.reference === reference);
    const isHighlighted = highlights.includes(reference);
    return (
      <View style={[styles.verseRow, isBookmarked && styles.verseBookmarked, isHighlighted && styles.verseHighlighted]}>
        <Text style={styles.verseNumber}>{item.verse}</Text>
        <View style={styles.verseContent}>
          <Text style={[styles.verseText, { fontSize, lineHeight }]}>{item.text.trim()}</Text>
          <View style={styles.verseActions}>
            <TouchableOpacity
              style={[styles.actionBtn, isBookmarked && styles.actionBtnActive]}
              disabled={!hydrated}
              onPress={() => {
                toggleBookmark({ reference, text: item.text, translation });
                Toast.show({
                  type: isBookmarked ? 'info' : 'success',
                  text1: isBookmarked ? 'Bookmark removed' : 'Verse saved!',
                  text2: displayReference(reference, translation),
                  visibilityTime: 2000,
                  position: 'bottom',
                });
              }}
            >
              <Ionicons name={isBookmarked ? 'bookmark' : 'bookmark-outline'} size={16}
                color={isBookmarked ? colors.secondary : colors.textSecondary} />
              <Text style={[styles.actionText, isBookmarked && { color: colors.secondary }]}>{isBookmarked ? 'Saved' : 'Save'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, isHighlighted && styles.actionBtnActive]}
              disabled={!hydrated} onPress={() => toggleHighlight(reference)} accessibilityLabel="Highlight verse">
              <Ionicons name="color-wand-outline" size={16} color={isHighlighted ? colors.accent : colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => shareVerse(item.text, reference, translation)}>
              <Ionicons name="share-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.actionText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({
              pathname: '/sharecard',
              params: { verseText: item.text.trim(), verseRef: reference, translation },
            })}>
              <Ionicons name="image-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.actionText}>Card</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <DivineHeader
        title={bookTitle}
        subtitle={`Chapter ${currentChapter}${translation ? ` (${translation.toUpperCase()})` : ''}`}
        onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/bible')}
        right={<>
          <TouchableOpacity style={styles.headerBtn} onPress={cycleFontSize} accessibilityLabel="Change font size">
            <Ionicons name="text-outline" size={22} color={colors.textLight} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.push('/bookmarks')} accessibilityLabel="Saved verses">
            <Ionicons name="bookmark-outline" size={22} color={colors.textLight} />
          </TouchableOpacity>
        </>}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading {bookTitle} {currentChapter}...</Text>
        </View>
      ) : error ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Unable to load this chapter. Check your internet connection.</Text>
          <TouchableOpacity style={styles.navBtn} onPress={() => setRetry(value => value + 1)}>
            <Text style={styles.navText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          key={`${bookName}-${currentChapter}`}
          data={verses}
          keyExtractor={item => `${item.verse}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.chapterHeading}>
              <Text style={styles.chapterLabel}>CHAPTER</Text>
              <Text style={styles.chapterNumber}>{currentChapter}</Text>
              <Ornament line={64} />
            </View>
          }
          ListFooterComponent={<Ornament line={64} style={styles.chapterEnd} />}
          renderItem={renderVerse}
        />
      )}

      <View style={[styles.navBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={[styles.navBtn, currentChapter <= 1 && styles.navBtnDisabled]}
          onPress={() => setCurrentChapter(value => Math.max(1, value - 1))} disabled={currentChapter <= 1}>
          <Ionicons name="chevron-back" size={20} color={currentChapter <= 1 ? colors.textSecondary : colors.accent} />
          <Text style={[styles.navText, currentChapter <= 1 && styles.navTextDisabled]}>Previous</Text>
        </TouchableOpacity>
        <View style={styles.chapterBadge}><Text style={styles.chapterBadgeText}>Ch. {currentChapter}</Text></View>
        <TouchableOpacity style={[styles.navBtn, currentChapter >= maxChapter && styles.navBtnDisabled]}
          onPress={() => setCurrentChapter(value => Math.min(maxChapter, value + 1))} disabled={currentChapter >= maxChapter}>
          <Text style={[styles.navText, currentChapter >= maxChapter && styles.navTextDisabled]}>Next</Text>
          <Ionicons name="chevron-forward" size={20} color={currentChapter >= maxChapter ? colors.textSecondary : colors.accent} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  loadingText: { marginTop: 12, color: colors.textSecondary, fontSize: 15, textAlign: 'center' },
  listContent: { padding: Spacing.md },
  chapterHeading: { alignItems: 'center', marginTop: 4, marginBottom: Spacing.lg },
  chapterLabel: { fontSize: 11, letterSpacing: 3, color: colors.textSecondary },
  chapterNumber: { fontFamily: Fonts?.serif, fontSize: 44, lineHeight: 56, fontWeight: 'bold', color: colors.accent, marginBottom: 6 },
  chapterEnd: { marginTop: Spacing.sm, marginBottom: Spacing.md },
  verseRow: {
    flexDirection: 'row',
    marginBottom: 14,
    borderRadius: BorderRadius.md,
    padding: 8,
  },
  verseBookmarked: {
    borderLeftWidth: 3,
    borderLeftColor: colors.secondary,
  },
  verseHighlighted: { backgroundColor: colors.verseHighlight },
  verseNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
    width: 28,
    marginTop: 3,
  },
  verseContent: { flex: 1 },
  verseText: { fontSize: 16, lineHeight: 26, color: colors.text },
  verseActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
    paddingHorizontal: 10,
  },
  actionBtnActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.verseHighlight,
  },
  actionText: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  navBtnDisabled: { opacity: 0.4 },
  navText: { fontSize: 14, fontWeight: '500', color: colors.accent },
  navTextDisabled: { color: colors.textSecondary },
  chapterBadge: {
    backgroundColor: colors.accent + '18',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  chapterBadgeText: { fontSize: 13, fontWeight: '600', color: colors.accent },
});
