import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadSettings } from '../services/settingsService';

/** The chosen translation, read again whenever the screen is opened. Undefined until it is known. */
export function useBibleTranslation(): string | undefined {
  const [translation, setTranslation] = useState<string>();
  useFocusEffect(useCallback(() => {
    let active = true;
    void loadSettings().then(settings => { if (active) setTranslation(settings.translation); });
    return () => { active = false; };
  }, []));
  return translation;
}
