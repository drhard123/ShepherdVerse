import { Alert, Share } from 'react-native';

export async function shareVerse(text: string, reference: string) {
  try {
    await Share.share({ message: `${text.trim()}\n\n${reference} (WEB)\n— ShepherdVerse` });
  } catch {
    Alert.alert('Unable to share', 'Please try again.');
  }
}
