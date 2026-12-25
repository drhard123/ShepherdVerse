export type Translation = {
  id: string;
  name: string;
  shortName: string;
  language: string;
};

// The first entry is the default.
export const TRANSLATIONS: Translation[] = [
  { id: 'web', name: 'World English Bible', shortName: 'WEB', language: 'English' },
  { id: 'kjv', name: 'King James Version', shortName: 'KJV', language: 'English' },
];

export const DEFAULT_TRANSLATION = TRANSLATIONS[0].id;

/** Moves choices saved by older app versions, which offered more translations, to the default. */
export const supportedTranslation = (id: string) =>
  TRANSLATIONS.some(translation => translation.id === id) ? id : DEFAULT_TRANSLATION;
