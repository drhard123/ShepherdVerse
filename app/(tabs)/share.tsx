import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CardCreator } from '../../components/CardCreator';
import { Spacing, ThemeColors } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useTheme';

export default function ShareScreen() {
  const styles = useThemedStyles(createStyles);
  const { verseText, verseRef, text, reference, translation } = useLocalSearchParams<{
    verseText?: string;
    verseRef?: string;
    text?: string;
    reference?: string;
    translation?: string;
  }>();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Verse Card Creator</Text>
        <Text style={styles.bannerSub}>Create beautiful cards to share God&apos;s word</Text>
      </View>
      <CardCreator verseText={verseText ?? text} verseRef={verseRef ?? reference} translation={translation} editable />
    </ScrollView>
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
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: colors.textLight },
  bannerSub: { fontSize: 13, color: colors.bannerSubtext, marginTop: 4 },
});
