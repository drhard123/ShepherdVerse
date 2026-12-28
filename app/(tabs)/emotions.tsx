import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Emotion, EMOTION_GROUPS, UNSURE } from '../../constants/emotions';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../../constants/theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { getUserName } from '../../services/onboardingService';

export default function EmotionsScreen() {
  const { colors, dark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    void getUserName().then(name => { if (active) setUserName(name); });
    return () => { active = false; };
  }, []));

  const open = (emotion: Emotion) => router.push({ pathname: '/emotion', params: { id: emotion.id } });

  return (
    <View style={styles.container}>
      <View style={[styles.banner, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.bannerTitle}>How is your heart{userName ? `, ${userName}` : ' today'}?</Text>
        <Text style={styles.bannerSubtitle}>Choose what fits, and let God&apos;s word meet you there</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.unsure} onPress={() => open(UNSURE)} accessibilityRole="button">
          <Text style={styles.unsureEmoji}>{UNSURE.emoji}</Text>
          <View style={styles.unsureText}>
            <Text style={styles.unsureTitle}>Not sure how you feel?</Text>
            <Text style={styles.unsureSubtitle}>Start here with a few words of comfort</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.accent} />
        </TouchableOpacity>

        {EMOTION_GROUPS.map(group => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle} accessibilityRole="header">{group.title}</Text>
            <Text style={styles.groupSubtitle}>{group.subtitle}</Text>
            <View style={styles.grid}>
              {group.emotions.map(emotion => (
                <TouchableOpacity
                  key={emotion.id}
                  style={[styles.tile, { backgroundColor: emotion.color + (dark ? '2E' : '1C'), borderColor: emotion.color + '55' }]}
                  onPress={() => open(emotion)}
                  accessibilityRole="button"
                  accessibilityLabel={emotion.title}
                >
                  <Text style={styles.tileEmoji}>{emotion.emoji}</Text>
                  <Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit>{emotion.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  banner: { backgroundColor: colors.primary, paddingHorizontal: Spacing.lg, paddingBottom: 20 },
  bannerTitle: { fontFamily: Fonts?.serif, fontSize: 25, fontWeight: 'bold', color: colors.textLight },
  bannerSubtitle: { fontSize: 14, color: colors.bannerSubtext, marginTop: 6 },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl },
  unsure: {
    flexDirection: 'row', alignItems: 'center', padding: Spacing.md,
    backgroundColor: colors.verseHighlight, borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: colors.verseBorder,
  },
  unsureEmoji: { fontSize: 26 },
  unsureText: { flex: 1, marginHorizontal: 12 },
  unsureTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  unsureSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  group: { marginTop: Spacing.lg },
  groupTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  groupSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: {
    width: '48.5%', minHeight: 60, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 12, borderRadius: BorderRadius.lg, borderWidth: 1,
  },
  tileEmoji: { fontSize: 24, marginRight: 10 },
  tileLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
});
