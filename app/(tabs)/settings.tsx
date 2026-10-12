import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../constants/theme';
import { useReadingStore } from '../../services/readingStore';

export default function SettingsScreen() {
  const { fontSize, cycleFontSize } = useReadingStore();
  return <View style={styles.container}>
    <Text style={styles.title}>Reading preferences</Text>
    <TouchableOpacity style={styles.button} onPress={cycleFontSize}><Text style={styles.text}>Reader font size: {fontSize} · Tap to change</Text></TouchableOpacity>
    <Text style={styles.text}>World English Bible (WEB), public domain. Bible reading needs internet; saved verses stay on this device.</Text>
    <Text style={styles.text}>Emotion suggestions are curated verses. No account, API key, or AI subscription is required.</Text>
    <Text style={styles.text}>Languages, reminders, and themes are planned features.</Text>
  </View>;
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, gap: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: Colors.primary },
  button: { padding: 16, borderRadius: 12, backgroundColor: Colors.surface },
  text: { fontSize: 15, lineHeight: 24, color: Colors.text },
});
