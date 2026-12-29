import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { findTranslation, LANGUAGES, translationsIn } from '../services/translations';

type Props = { value: string; onChange: (translation: string) => void };

/** Picks the language of the Bible text, then one of its versions. */
export function BibleChooser({ value, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const selected = findTranslation(value);

  return (
    <View style={styles.container}>
      <View style={styles.languages} accessibilityRole="radiogroup">
        {LANGUAGES.map(language => {
          const active = language.id === selected.language;
          return (
            <TouchableOpacity
              key={language.id}
              style={[styles.language, active && styles.active]}
              onPress={() => { if (!active) onChange(translationsIn(language.id)[0].id); }}
              accessibilityRole="radio"
              accessibilityLabel={`${language.name} Bible`}
              accessibilityState={{ checked: active }}
            >
              <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? colors.secondary : colors.border} style={styles.check} />
              <Text style={[styles.languageName, active && { color: colors.accent }]}>{language.nativeName}</Text>
              <Text style={styles.sample}>{language.sample}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.versions} accessibilityRole="radiogroup">
        {translationsIn(selected.language).map((translation, index) => {
          const active = translation.id === selected.id;
          return (
            <TouchableOpacity
              key={translation.id}
              style={[styles.version, index > 0 && styles.versionBorder]}
              onPress={() => onChange(translation.id)}
              accessibilityRole="radio"
              accessibilityLabel={translation.name}
              accessibilityState={{ checked: active }}
            >
              <Ionicons name="book-outline" size={20} color={active ? colors.accent : colors.textSecondary} />
              <View style={styles.versionText}>
                <Text style={[styles.versionName, active && { color: colors.accent }]}>{translation.name}</Text>
                <Text style={styles.versionShort}>{translation.shortName}</Text>
              </View>
              {active && <Ionicons name="checkmark" size={20} color={colors.accent} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { width: '100%', gap: 12 },
  languages: { flexDirection: 'row', gap: 12 },
  language: {
    flex: 1, alignItems: 'center', paddingHorizontal: 10, paddingTop: 30, paddingBottom: 16,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
    // Shaped like a chapel window.
    borderTopLeftRadius: 72, borderTopRightRadius: 72, borderBottomLeftRadius: BorderRadius.lg, borderBottomRightRadius: BorderRadius.lg,
  },
  active: { borderColor: colors.secondary, backgroundColor: colors.verseHighlight },
  check: { marginBottom: 8 },
  languageName: { fontFamily: Fonts?.serif, fontSize: 20, lineHeight: 30, fontWeight: '700', color: colors.text },
  sample: { fontSize: 12, lineHeight: 19, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  versions: { backgroundColor: colors.surface, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  version: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingVertical: 12, minHeight: 60 },
  versionBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  versionText: { flex: 1 },
  versionName: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: colors.text },
  versionShort: { fontSize: 12, color: colors.textSecondary },
});
