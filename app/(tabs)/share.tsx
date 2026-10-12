import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Colors } from '../../constants/theme';
import { shareVerse } from '../../services/shareVerse';

export default function ShareScreen() {
  const { text: suppliedText, reference: suppliedReference } = useLocalSearchParams<{ text?: string; reference?: string }>();
  const [text, setText] = useState(suppliedText ?? '');
  const [reference, setReference] = useState(suppliedReference ?? '');
  useEffect(() => {
    setText(suppliedText ?? '');
    setReference(suppliedReference ?? '');
  }, [suppliedText, suppliedReference]);
  const [busy, setBusy] = useState(false);
  const card = useRef<ViewShot>(null);
  const verseText = text;
  const verseReference = reference;
  const shareImage = async () => {
    let uri: string | undefined;
    setBusy(true);
    try {
      if (!await Sharing.isAvailableAsync()) { await shareVerse(verseText, verseReference); return; }
      uri = await card.current?.capture?.();
      if (!uri) throw new Error('Capture failed');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share verse card' });
    } catch { Alert.alert('Unable to create card', 'Please try again or share the verse as text.'); }
    finally {
      if (uri) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      setBusy(false);
    }
  };
  return <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Create a verse card</Text>
    <TextInput multiline style={styles.input} placeholder="Enter verse text, or choose Create Card in Emotions" value={verseText} onChangeText={setText} />
    <TextInput style={styles.input} placeholder="Reference (for example John 3:16)" value={verseReference} onChangeText={setReference} />
    <ViewShot ref={card} options={{ format: 'png', quality: 1 }}>
      <View style={styles.card} collapsable={false}><Text style={styles.verse}>{verseText || 'Your verse will appear here'}</Text><Text style={styles.reference}>{verseReference}</Text><Text style={styles.brand}>ShepherdVerse · WEB</Text></View>
    </ViewShot>
    <TouchableOpacity disabled={busy || !verseText.trim()} style={styles.button} onPress={shareImage}><Text style={styles.buttonText}>{busy ? 'Creating…' : 'Share image'}</Text></TouchableOpacity>
    <TouchableOpacity disabled={!verseText.trim()} style={styles.button} onPress={() => shareVerse(verseText, verseReference)}><Text style={styles.buttonText}>Share text</Text></TouchableOpacity>
  </ScrollView>;
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 22, color: Colors.primary, fontWeight: 'bold' },
  input: { backgroundColor: Colors.surface, padding: 16, borderRadius: 12, fontSize: 16, color: Colors.text },
  card: { backgroundColor: Colors.primary, padding: 28, borderRadius: 16 },
  verse: { color: '#fff', fontSize: 22, lineHeight: 34 },
  reference: { color: '#fff', fontSize: 16, marginTop: 20, textAlign: 'right' },
  brand: { color: '#A8D5AA', marginTop: 24, fontSize: 12 },
  button: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
