import type { Ref } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { CardTemplate } from '../constants/cardTemplates';
import { BorderRadius, Fonts, Spacing } from '../constants/theme';
import { displayReference } from '../services/references';
import { isMalayalam } from '../services/translations';

type Props = {
  ref?: Ref<View>;
  template: CardTemplate;
  text: string;
  reference: string;
  translation: string;
};

const FOOTER_HEIGHT = 74;

/** The largest size at which the verse fits its area; very long verses stop at 13 and make the card taller. */
function fitFontSize(length: number, width: number, height: number, letterArea: number) {
  const size = Math.sqrt((width * height * 0.8) / (letterArea * Math.max(length, 1)));
  return Math.round(Math.max(13, Math.min(24, size)));
}

export function VerseCard({ ref, template, text, reference, translation }: Props) {
  const window = useWindowDimensions();
  const width = Math.min(window.width - Spacing.md * 2, 480);
  const height = width * 1.25;
  const verse = text.replace(/\s+/g, ' ').trim() || 'Your verse will appear here';
  // Malayalam is recognised from the text too, because people can type their own verse.
  const malayalam = isMalayalam(translation) || /[\u0D00-\u0D7F]/.test(verse);
  const label = displayReference(reference, translation);
  const fontSize = fitFontSize(verse.length, width * (1 - template.side * 2), height * (1 - template.top - template.bottom) - FOOTER_HEIGHT, malayalam ? 1.3 : 0.78);
  const shadow = { textShadowColor: template.shadow, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 };

  return (
    <View style={[styles.frame, { width }]}>
      {/* Only this inner view is captured, so shared images keep square corners. */}
      <View
        ref={ref}
        collapsable={false}
        style={{
          minHeight: height,
          backgroundColor: template.background,
          paddingTop: height * template.top,
          paddingBottom: height * template.bottom,
          paddingHorizontal: width * template.side,
          justifyContent: 'center',
        }}
      >
        {/* The wrapper ignores the card's padding; percentage sizes on the image alone would not. */}
        <View style={StyleSheet.absoluteFill}>
          <Image source={template.image} style={styles.artwork} resizeMode="cover" fadeDuration={0} />
        </View>
        <Text style={[styles.verse, shadow, { color: template.textColor, fontSize, lineHeight: fontSize * (malayalam ? 1.7 : 1.5) }, malayalam && styles.upright]}>
          &ldquo;{verse}&rdquo;
        </Text>
        <View style={[styles.divider, { backgroundColor: template.accent }]} />
        {!!label && <Text style={[styles.reference, shadow, { color: template.accent }]}>{label}</Text>}
        <Text style={[styles.watermark, shadow, { color: template.textColor }]}>ShepherdVerse · {translation.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', borderRadius: BorderRadius.xl, overflow: 'hidden' },
  artwork: { width: '100%', height: '100%' },
  verse: { fontFamily: Fonts?.serif, fontStyle: 'italic', textAlign: 'center' },
  // Android slants Malayalam artificially, which makes it hard to read.
  upright: { fontStyle: 'normal' },
  divider: { width: 44, height: 1.5, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
  reference: { fontFamily: Fonts?.serif, fontSize: 15, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  watermark: { fontSize: 9, letterSpacing: 1.5, textAlign: 'center', marginTop: 8, opacity: 0.85 },
});
