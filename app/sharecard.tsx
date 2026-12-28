import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardCreator } from '../components/CardCreator';
import { Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';

export default function ShareCardScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { verseText, verseRef, translation, template } = useLocalSearchParams<{
    verseText?: string;
    verseRef?: string;
    translation?: string;
    template?: string;
  }>();

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={22} color={colors.textLight} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Verse Card</Text>
        <View style={{ width: 34 }} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <CardCreator verseText={verseText} verseRef={verseRef} translation={translation} initialTemplate={template} />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    paddingHorizontal: Spacing.md,
  },
  backBtn: { padding: 6, width: 34 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: colors.textLight, textAlign: 'center' },
});
