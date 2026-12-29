import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardCreator } from '../components/CardCreator';
import { DivineHeader } from '../components/DivineHeader';
import { ThemeColors } from '../constants/theme';
import { useThemedStyles } from '../hooks/useTheme';

export default function ShareCardScreen() {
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
      <DivineHeader title="Create Verse Card" onBack={() => router.back()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <CardCreator verseText={verseText} verseRef={verseRef} translation={translation} initialTemplate={template} />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
