import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BorderRadius, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { SavedVerse, useReadingStore } from '../services/readingStore';
import { shareVerse } from '../services/shareVerse';

export default function BookmarksScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bookmarks, hydrated, removeBookmark } = useReadingStore();

  const handleDelete = (reference: string) => {
    if (Platform.OS === 'web') {
      const browser = globalThis as typeof globalThis & { confirm: (message: string) => boolean };
      if (browser.confirm('Remove this verse from your saved list?')) removeBookmark(reference);
      return;
    }
    Alert.alert('Remove Bookmark', 'Remove this verse from your saved list?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeBookmark(reference) },
    ]);
  };

  const renderItem = ({ item }: { item: SavedVerse }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Ionicons name="bookmark" size={16} color={colors.secondary} />
        <Text style={styles.reference}>{item.reference}{item.translation ? ` (${item.translation.toUpperCase()})` : ''}</Text>
        {item.emotion && <View style={styles.emotionBadge}><Text style={styles.emotionText}>{item.emotion}</Text></View>}
      </View>
      <Text style={styles.verseText}>&quot;{item.text.trim()}&quot;</Text>
      <View style={styles.cardBottom}>
        <Text style={styles.savedDate}>
          {item.savedAt ? new Date(item.savedAt).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
          }) : ''}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => shareVerse(item.text, item.reference, item.translation ?? '')} accessibilityLabel="Share verse">
            <Ionicons name="share-outline" size={20} color={colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push({
            pathname: '/sharecard',
            params: { verseText: item.text, verseRef: item.reference, translation: item.translation ?? '' },
          })} accessibilityLabel="Create verse card">
            <Ionicons name="image-outline" size={20} color={colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.reference)} accessibilityLabel="Remove bookmark">
            <Ionicons name="trash-outline" size={20} color={colors.notification} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.banner, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={[styles.backButton, { top: insets.top + 12 }]} accessibilityLabel="Back"
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/bible')}>
          <Ionicons name="arrow-back" size={22} color={colors.textLight} />
        </TouchableOpacity>
        <Text style={styles.bannerTitle}>Saved Verses</Text>
        <Text style={styles.bannerSub}>{bookmarks.length} {bookmarks.length === 1 ? 'verse' : 'verses'} saved</Text>
      </View>
      {!hydrated ? <View style={styles.emptyContainer}><ActivityIndicator size="large" color={colors.accent} /></View> : (
        <FlatList
          data={bookmarks}
          keyExtractor={item => item.reference}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + Spacing.md }, !bookmarks.length && { flex: 1 }]}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="bookmark-outline" size={64} color={colors.border} />
              <Text style={styles.emptyTitle}>No saved verses yet</Text>
              <Text style={styles.emptySub}>Tap the bookmark icon on any verse in the Bible reader or Emotions tab to save it here.</Text>
            </View>
          }
        />
      )}
    </View>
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
  backButton: { position: 'absolute', left: 16, padding: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: colors.textLight },
  bannerSub: { fontSize: 13, color: colors.bannerSubtext, marginTop: 4 },
  emptyContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40,
  },
  emptyTitle: {
    fontSize: 18, fontWeight: '600', color: colors.text, marginTop: 16,
  },
  emptySub: {
    fontSize: 14, color: colors.textSecondary, textAlign: 'center',
    marginTop: 8, lineHeight: 22,
  },
  listContent: { padding: Spacing.md },
  card: {
    backgroundColor: colors.surface, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: 12,
    borderWidth: 0.5, borderColor: colors.border,
    borderLeftWidth: 3, borderLeftColor: colors.secondary,
  },
  cardTop: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10,
  },
  reference: { fontSize: 14, fontWeight: '700', color: colors.accent, flex: 1 },
  emotionBadge: {
    backgroundColor: colors.accent + '18', paddingHorizontal: 8,
    paddingVertical: 2, borderRadius: BorderRadius.full,
  },
  emotionText: { fontSize: 11, color: colors.accent, fontWeight: '600' },
  verseText: {
    fontSize: 15, lineHeight: 24, color: colors.text, fontStyle: 'italic',
  },
  cardBottom: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 10,
  },
  savedDate: { fontSize: 12, color: colors.textSecondary },
  deleteBtn: { padding: 4 },
});
