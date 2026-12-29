import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BorderRadius, Fonts, Spacing, ThemeColors } from '../constants/theme';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { Ornament } from './Ornament';

type Props = {
  title: string;
  subtitle?: string;
  /** Small line above the title. */
  overline?: string;
  /** Shows a back arrow and the smaller layout used by inner screens. */
  onBack?: () => void;
  /** Buttons on the right of the smaller layout. */
  right?: ReactNode;
};

/** Screen title over rays of light. It fills the area behind the status bar, so keep it out of scrolling content. */
export function DivineHeader({ title, subtitle, overline, onBack, right }: Props) {
  const { dark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + (onBack ? 10 : 16) }]}>
      <Image source={require('../assets/divine/header.jpg')} style={styles.artwork} fadeDuration={0} />
      {dark && <View style={[StyleSheet.absoluteFill, styles.night]} />}
      {onBack ? (
        <View style={styles.row}>
          <View style={styles.side}>
            <TouchableOpacity onPress={onBack} style={styles.button} accessibilityRole="button" accessibilityLabel="Back">
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.center}>
            <Text style={styles.smallTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
            {!!subtitle && <Text style={styles.smallSubtitle}>{subtitle}</Text>}
          </View>
          <View style={[styles.side, styles.right]}>{right}</View>
        </View>
      ) : (
        <>
          {!!overline && <Text style={styles.overline}>{overline}</Text>}
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          <Ornament color="#F3D27C" style={styles.ornament} />
        </>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    backgroundColor: colors.primary, overflow: 'hidden', paddingHorizontal: Spacing.md, paddingBottom: 14,
    borderBottomLeftRadius: BorderRadius.xl, borderBottomRightRadius: BorderRadius.xl,
  },
  // Anchored to the top, so that the light always falls from above whatever the header's height.
  artwork: { position: 'absolute', top: 0, left: 0, right: 0, width: undefined, height: undefined, aspectRatio: 1.2 },
  night: { backgroundColor: 'rgba(4,12,6,0.45)' },
  overline: { fontSize: 12, letterSpacing: 0.6, color: '#F6E3AE', textAlign: 'center', marginBottom: 4 },
  title: { fontFamily: Fonts?.serif, fontSize: 26, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#DCEFD9', textAlign: 'center', marginTop: 5 },
  ornament: { marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  // Equal sides keep the title in the middle.
  side: { width: 80, flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  button: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center' },
  smallTitle: { fontFamily: Fonts?.serif, fontSize: 19, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
  smallSubtitle: { fontSize: 12, color: '#DCEFD9', marginTop: 2 },
});
