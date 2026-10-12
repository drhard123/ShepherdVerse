import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useReadingStore } from '../services/readingStore';
import { shareVerse } from '../services/shareVerse';
import { Colors } from '../constants/theme';

export default function BookmarksScreen() {
  const { bookmarks, toggleBookmark } = useReadingStore();
  return <FlatList style={styles.container} contentContainerStyle={{ padding: 20 }} data={bookmarks}
    keyExtractor={item => item.reference}
    ListEmptyComponent={<Text style={styles.text}>No saved verses yet. Save a verse from the reader or Emotions tab.</Text>}
    renderItem={({ item }) => <View style={styles.card}>
      <Text style={styles.text}>{item.text.trim()}</Text><Text style={styles.reference}>{item.reference} (WEB)</Text>
      <View style={styles.actions}>
        <TouchableOpacity onPress={() => shareVerse(item.text, item.reference)}><Text style={styles.reference}>Share</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => toggleBookmark(item)}><Text style={styles.reference}>Remove</Text></TouchableOpacity>
      </View>
    </View>} />;
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  card: { padding: 16, backgroundColor: Colors.surface, borderRadius: 12, marginBottom: 12 },
  text: { fontSize: 16, lineHeight: 26, color: Colors.text },
  reference: { color: Colors.primary, fontWeight: '600', marginTop: 12 },
  actions: { flexDirection: 'row', gap: 24 },
});
