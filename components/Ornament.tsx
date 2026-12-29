import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

type Props = {
  color?: string;
  /** Length of the line on each side of the cross. */
  line?: number;
  style?: StyleProp<ViewStyle>;
};

/** A small cross between two fine lines. Decorative, so screen readers skip it. */
export function Ornament({ color, line = 44, style }: Props) {
  const { colors } = useTheme();
  const fill = { backgroundColor: color ?? colors.secondary };
  const side = (reverse: boolean) => (
    <View style={[styles.side, reverse && styles.reverse]}>
      <View style={[styles.line, fill, { width: line }]} />
      <View style={[styles.diamond, fill]} />
    </View>
  );
  return (
    <View style={[styles.row, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {side(false)}
      <View style={styles.cross}>
        <View style={[styles.upright, fill]} />
        <View style={[styles.beam, fill]} />
      </View>
      {side(true)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reverse: { flexDirection: 'row-reverse' },
  line: { height: 1, opacity: 0.6 },
  diamond: { width: 4, height: 4, transform: [{ rotate: '45deg' }] },
  cross: { width: 12, height: 18, alignItems: 'center' },
  upright: { width: 2, height: 18, borderRadius: 1 },
  beam: { position: 'absolute', top: 5, width: 12, height: 2, borderRadius: 1 },
});
