import { Alert, Share } from 'react-native';
import { displayReference } from './references';

export async function shareVerse(text: string, reference: string, translation: string = 'web') {
  try {
    const translationLabel = translation.trim().toUpperCase();
    const translationSuffix = translationLabel ? ` (${translationLabel})` : '';
    await Share.share({ message: `${text.trim()}\n\n${displayReference(reference, translation)}${translationSuffix}\n— ShepherdVerse` });
  } catch {
    Alert.alert('Unable to share', 'Please try again.');
  }
}
