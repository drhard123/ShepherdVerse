import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { CardCreator } from '../../components/CardCreator';
import { DivineHeader } from '../../components/DivineHeader';
import { ThemeColors } from '../../constants/theme';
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
    <View style={styles.container}>
      <DivineHeader title="Verse Card Creator" subtitle="Create beautiful cards to share God's word" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <CardCreator verseText={verseText ?? text} verseRef={verseRef ?? reference} translation={translation} editable />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
