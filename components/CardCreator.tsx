import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { CARD_TEMPLATES } from '../constants/cardTemplates';
import { BorderRadius, Spacing, ThemeColors } from '../constants/theme';
import { useBibleTranslation } from '../hooks/useBibleTranslation';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { getDailyVerse } from '../services/bibleApi';
import { displayReference } from '../services/references';
import { loadSettings } from '../services/settingsService';
import { shareVerse } from '../services/shareVerse';
import { DEFAULT_TRANSLATION } from '../services/translations';
import { VerseCard } from './VerseCard';

type Props = {
  verseText?: string;
  verseRef?: string;
  translation?: string;
  /** Id of the background selected at first. */
  initialTemplate?: string;
  /** Lets the user type their own verse and reference. */
  editable?: boolean;
};

/** Preview, background picker and share buttons for a verse card. Render it inside a ScrollView. */
export function CardCreator({ verseText = '', verseRef = '', translation: suppliedTranslation, initialTemplate, editable = false }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [displayVerse, setDisplayVerse] = useState({ text: verseText, reference: verseRef });
  // A verse typed by hand is labelled with the Bible chosen in Settings.
  const preferredTranslation = useBibleTranslation();
  const [verseTranslation, setTranslation] = useState(suppliedTranslation);
  const translation = verseTranslation ?? preferredTranslation ?? DEFAULT_TRANSLATION;
  const [loading, setLoading] = useState(false);
  const [template, setTemplate] = useState(() => CARD_TEMPLATES.find(item => item.id === initialTemplate) ?? CARD_TEMPLATES[0]);
  const [saving, setSaving] = useState(false);
  const cardRef = useRef<View>(null);

  useEffect(() => {
    setDisplayVerse({ text: verseText, reference: verseRef });
    setTranslation(suppliedTranslation);
  }, [verseText, verseRef, suppliedTranslation]);

  const loadVerse = async () => {
    setLoading(true);
    try {
      const settings = await loadSettings();
      const data = await getDailyVerse(settings.translation);
      if (data) {
        setDisplayVerse({ text: data.text, reference: displayReference(data.reference, settings.translation) });
        setTranslation(settings.translation);
      } else {
        Alert.alert('Unable to load verse', 'Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const shareImage = async () => {
    if (saving || !displayVerse.text.trim()) return;
    let uri: string | undefined;
    setSaving(true);
    try {
      if (!await Sharing.isAvailableAsync()) {
        await shareVerse(displayVerse.text, displayVerse.reference, translation);
        return;
      }
      uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!uri) throw new Error('Capture failed');
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share your verse card',
      });
    } catch {
      Alert.alert('Unable to create card', 'Please try again or share the verse as text.');
    } finally {
      if (uri) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      setSaving(false);
    }
  };

  return (
    <>
      {editable && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Verse</Text>
          <TextInput
            multiline
            style={styles.input}
            placeholder="Enter verse text, or load today's verse"
            placeholderTextColor={colors.textSecondary}
            value={displayVerse.text}
            onChangeText={value => setDisplayVerse(current => ({ ...current, text: value }))}
          />
          <TextInput
            style={styles.input}
            placeholder="Reference (for example John 3:16)"
            placeholderTextColor={colors.textSecondary}
            value={displayVerse.reference}
            onChangeText={value => setDisplayVerse(current => ({ ...current, reference: value }))}
          />
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Preview</Text>
        <VerseCard ref={cardRef} template={template} text={displayVerse.text} reference={displayVerse.reference} translation={translation} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Choose Background</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CARD_TEMPLATES.map(item => {
            const selected = item.id === template.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.template}
                onPress={() => setTemplate(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.label} background`}
                accessibilityState={{ selected }}
              >
                <Image source={item.image} style={[styles.templateImage, selected && styles.templateImageSelected]} resizeMethod="resize" />
                {selected && <Ionicons name="checkmark-circle" size={20} color={colors.secondary} style={styles.templateCheck} />}
                <Text style={[styles.templateLabel, selected && styles.templateLabelSelected]} numberOfLines={1}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Load Different Verse */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.loadBtn} onPress={loadVerse} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.textLight} size="small" />
          ) : (
            <>
              <Ionicons name="refresh" size={18} color={colors.textLight} />
              <Text style={styles.loadBtnText}>Load Today&apos;s Verse</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Action Buttons */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Export & Share</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            onPress={shareImage}
            disabled={saving || loading || !displayVerse.text.trim()}
          >
            <Ionicons name="image-outline" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Share Image</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#25D366' }]}
            onPress={() => shareVerse(displayVerse.text, displayVerse.reference, translation)}
            disabled={saving || loading || !displayVerse.text.trim()}
          >
            <Ionicons name="share-outline" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Share Text</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.shareAllBtn}
          onPress={shareImage}
          disabled={saving || loading || !displayVerse.text.trim()}
        >
          {saving ? (
            <ActivityIndicator color={colors.accent} size="small" />
          ) : (
            <>
              <Ionicons name="share-social-outline" size={20} color={colors.accent} />
              <Text style={styles.shareAllBtnText}>Share to Instagram / Facebook / More</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.tipBox}>
        <Ionicons name="information-circle-outline" size={16} color={colors.accent} />
        <Text style={styles.tipText}>
          Tip: After tapping Share, choose Instagram Stories or Facebook Stories to post as a story!
        </Text>
      </View>

      <View style={{ height: 40 }} />
    </>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  section: { margin: Spacing.md, marginBottom: 0 },
  input: {
    backgroundColor: colors.surface, color: colors.text, padding: Spacing.md, fontSize: 16,
    borderRadius: BorderRadius.md, borderWidth: 0.5, borderColor: colors.border, marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13, fontWeight: '600', color: colors.textSecondary,
    marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  loadBtn: {
    backgroundColor: colors.primaryLight, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: 14, borderRadius: BorderRadius.lg,
  },
  loadBtnText: { color: colors.textLight, fontWeight: '600', fontSize: 15 },
  template: { width: 92, marginRight: 10, alignItems: 'center' },
  templateImage: {
    width: 88, height: 110, borderRadius: BorderRadius.md,
    borderWidth: 3, borderColor: 'transparent',
  },
  templateImageSelected: { borderColor: colors.secondary },
  templateCheck: { position: 'absolute', top: 8, right: 10 },
  templateLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '500', marginTop: 5, textAlign: 'center' },
  templateLabelSelected: { color: colors.accent, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8, padding: 14, borderRadius: BorderRadius.lg,
  },
  actionBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  shareAllBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: 14, borderRadius: BorderRadius.lg,
    borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.surface,
  },
  shareAllBtnText: { color: colors.accent, fontWeight: '600', fontSize: 14 },
  tipBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    margin: Spacing.md, marginTop: Spacing.md,
    backgroundColor: colors.verseHighlight, padding: 12,
    borderRadius: BorderRadius.md, borderWidth: 0.5, borderColor: colors.verseBorder,
  },
  tipText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
});
