import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { BorderRadius, Colors, Spacing } from '../constants/theme';
import { BOOK_CHAPTERS } from '../constants/BibleBooks';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReadingStore } from '../services/readingStore';
import { shareVerse } from '../services/shareVerse';
import { getChapter, VerseData } from '../services/bibleApi';

type Verse = {
  book_id: string;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
};

export default function ReaderScreen() {
  const { book, chapter } = useLocalSearchParams<{ book: string; chapter: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bookName = book && BOOK_CHAPTERS[book] ? book : 'John';
  const maxChapter = BOOK_CHAPTERS[bookName];
  const initialChapter = Math.max(1, Math.min(maxChapter, Math.floor(Number(chapter)) || 1));
  const { bookmarks, highlights, fontSize, toggleBookmark, toggleHighlight, cycleFontSize } = useReadingStore();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentChapter, setCurrentChapter] = useState(initialChapter);

  useEffect(() => { setCurrentChapter(initialChapter); }, [bookName, initialChapter]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setVerses([]);
    getChapter(bookName, currentChapter).then((data: VerseData | null) => {
      if (!active) return;
      setVerses(data?.verses ?? []);
      setError(!data);
      setLoading(false);
    });
    return () => { active = false; };
  }, [bookName, currentChapter, retry]);

  const goToPrev = () => {
    if (currentChapter > 1) setCurrentChapter(c => c - 1);
  };

  const goToNext = () => {
    if (currentChapter < maxChapter) setCurrentChapter(c => c + 1);
  };

  const renderVerse = ({ item }: { item: Verse }) => {
    const reference = `${bookName} ${currentChapter}:${item.verse}`;
    const isBookmarked = bookmarks.some(v => v.reference === reference);
    const isHighlighted = highlights.includes(reference);

    return (
      <View style={[styles.verseRow, isHighlighted && styles.verseHighlighted]}>
        <Text style={styles.verseNumber}>{item.verse}</Text>
        <View style={styles.verseContent}>
          <Text style={[styles.verseText, { fontSize, lineHeight: fontSize * 1.6 }]}>{item.text.trim()}</Text>
          <View style={styles.verseActions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => toggleBookmark({ reference, text: item.text })}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isBookmarked ? Colors.secondary : Colors.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => toggleHighlight(reference)}
            >
              <Ionicons
                name="color-wand-outline"
                size={16}
                color={isHighlighted ? Colors.primary : Colors.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => shareVerse(item.text, reference)}>
              <Ionicons name="share-outline" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/bible')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textLight} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{bookName}</Text>
          <Text style={styles.headerSubtitle}>Chapter {currentChapter}</Text>
        </View>
        <TouchableOpacity style={styles.backBtn} onPress={cycleFontSize} accessibilityLabel="Change font size">
          <Ionicons name="text-outline" size={22} color={Colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Verses */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading {bookName} {currentChapter}...</Text>
        </View>
      ) : error ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Unable to load this chapter. Check your internet connection.</Text>
          <TouchableOpacity style={styles.navBtn} onPress={() => setRetry(v => v + 1)}><Text style={styles.navText}>Retry</Text></TouchableOpacity>
        </View>
      ) : (
        <FlatList
          key={`${bookName}-${currentChapter}`}
          data={verses}
          keyExtractor={item => `${item.verse}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.chapterHeading}>Chapter {currentChapter}</Text>
          }
          renderItem={renderVerse}
        />
      )}

      {/* Chapter Navigation */}
      <View style={[styles.navBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[styles.navBtn, currentChapter <= 1 && styles.navBtnDisabled]}
          onPress={goToPrev}
          disabled={currentChapter <= 1}
        >
          <Ionicons name="chevron-back" size={20} color={currentChapter <= 1 ? Colors.border : Colors.primary} />
          <Text style={[styles.navText, currentChapter <= 1 && styles.navTextDisabled]}>Previous</Text>
        </TouchableOpacity>

        <View style={styles.chapterBadge}>
          <Text style={styles.chapterBadgeText}>Ch. {currentChapter}</Text>
        </View>

        <TouchableOpacity style={[styles.navBtn, currentChapter >= maxChapter && styles.navBtnDisabled]} onPress={goToNext} disabled={currentChapter >= maxChapter}>
          <Text style={styles.navText}>Next</Text>
          <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: Spacing.md,
  },
  backBtn: { padding: 6 },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.textLight },
  headerSubtitle: { fontSize: 12, color: '#A8D5AA', marginTop: 2 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: Colors.textSecondary, fontSize: 15 },
  listContent: { padding: Spacing.md },
  chapterHeading: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: Spacing.md,
    marginTop: 4,
  },
  verseRow: {
    flexDirection: 'row',
    marginBottom: 14,
    borderRadius: BorderRadius.md,
    padding: 8,
  },
  verseHighlighted: {
    backgroundColor: Colors.verseHighlight,
    borderLeftWidth: 3,
    borderLeftColor: Colors.secondary,
  },
  verseNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    width: 28,
    marginTop: 3,
  },
  verseContent: { flex: 1 },
  verseText: {
    fontSize: 16,
    lineHeight: 26,
    color: Colors.text,
  },
  verseActions: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 4,
  },
  actionBtn: {
    padding: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  navBtnDisabled: { opacity: 0.4 },
  navText: { fontSize: 14, fontWeight: '500', color: Colors.primary },
  navTextDisabled: { color: Colors.border },
  chapterBadge: {
    backgroundColor: Colors.primary + '18',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  chapterBadgeText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
});