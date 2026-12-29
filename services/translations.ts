export type Language = {
  id: string;
  name: string;
  /** The language's name written in its own script. */
  nativeName: string;
  /** John 1:1a, shown when choosing a language. */
  sample: string;
};

export type Translation = {
  id: string;
  name: string;
  shortName: string;
  language: string;
  /** Psalm 23:1, for the font size preview. */
  preview: string;
};

// The first entry of each list is the default. This is the language of the Bible text only; the app stays in English.
export const LANGUAGES: Language[] = [
  { id: 'en', name: 'English', nativeName: 'English', sample: 'In the beginning was the Word' },
  { id: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', sample: 'ആദിയിൽ വചനം ഉണ്ടായിരുന്നു' },
];

export const TRANSLATIONS: Translation[] = [
  { id: 'web', name: 'World English Bible', shortName: 'WEB', language: 'en', preview: 'Yahweh is my shepherd: I shall lack nothing.' },
  { id: 'kjv', name: 'King James Version', shortName: 'KJV', language: 'en', preview: 'The LORD is my shepherd; I shall not want.' },
  { id: 'mal', name: 'സത്യവേദപുസ്തകം (1910)', shortName: 'MAL', language: 'ml', preview: 'യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.' },
];

export const DEFAULT_TRANSLATION = TRANSLATIONS[0].id;

export const findTranslation = (id?: string): Translation =>
  TRANSLATIONS.find(translation => translation.id === id?.trim().toLowerCase()) ?? TRANSLATIONS[0];

/** Moves choices saved by older app versions, which offered more translations, to the default. */
export const supportedTranslation = (id: string) =>
  TRANSLATIONS.some(translation => translation.id === id) ? id : DEFAULT_TRANSLATION;

export const translationsIn = (language: string) => TRANSLATIONS.filter(translation => translation.language === language);

export const isMalayalam = (translation?: string) => findTranslation(translation).language === 'ml';
