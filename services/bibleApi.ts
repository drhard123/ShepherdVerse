import axios from 'axios';
import { BOOK_CODES } from '../constants/malayalamBooks';
import { parseReference } from './references';
import { isMalayalam } from './translations';

export interface VerseData {
  reference: string;
  text: string;
  translation_id: string;
  translation_name: string;
  verses: { book_id: string; book_name: string; chapter: number; verse: number; text: string }[];
}

const cache = new Map<string, VerseData>();
const pending = new Map<string, Promise<VerseData | null>>();

type MalayalamPart = string | { text?: string; lineBreak?: boolean };
type MalayalamChapter = { chapter: { content: { type: string; number?: number; content?: MalayalamPart[] }[] } };

const joinParts = (parts: MalayalamPart[] = []) => parts
  .map(part => typeof part === 'string' ? part : part.lineBreak ? '\n' : part.text ?? '')
  .join(' ')
  .replace(/[^\S\n]+/g, ' ')
  .replace(/ ?\n\s*/g, '\n')
  .replace(/ ([.,;:!?\]])/g, '$1')
  .replace(/\[ /g, '[')
  .trim();

/** Malayalam text is served a chapter at a time; single verses are taken from their chapter. */
async function fetchMalayalam(reference: string, translation: string): Promise<VerseData | null> {
  const parsed = parseReference(reference);
  if (!parsed) return null;
  const { book, chapter, verse } = parsed;
  if (verse) {
    const whole = await getReference(`${book} ${chapter}`, translation);
    const verses = whole?.verses.filter(item => item.verse === verse) ?? [];
    return whole && verses.length ? { ...whole, reference: `${book} ${chapter}:${verse}`, text: verses[0].text, verses } : null;
  }
  const { data } = await axios.get<MalayalamChapter>(`https://bible.helloao.org/api/mal_fbf/${BOOK_CODES[book]}/${chapter}.json`, { timeout: 12000 });
  const verses = data.chapter.content
    .filter(item => item.type === 'verse' && item.number)
    .map(item => ({ book_id: BOOK_CODES[book], book_name: book, chapter, verse: item.number!, text: joinParts(item.content) }));
  return {
    reference: `${book} ${chapter}`,
    text: verses.map(item => item.text).join('\n'),
    translation_id: translation,
    translation_name: 'സത്യവേദപുസ്തകം (1910)',
    verses,
  };
}

const fetchEnglish = (reference: string, translation: string): Promise<VerseData | null> =>
  axios.get<VerseData>(`https://bible-api.com/${encodeURIComponent(reference)}`, {
    params: { translation, single_chapter_book_matching: 'indifferent' }, timeout: 12000,
  }).then(({ data }) => {
    // The King James text has stray line breaks around some words. In WEB they mark lines of poetry.
    if (translation !== 'kjv' || !data.text || !Array.isArray(data.verses)) return data;
    const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
    return { ...data, text: tidy(data.text), verses: data.verses.map(item => ({ ...item, text: tidy(item.text) })) };
  });

// Defaults to the public-domain World English Bible; no API key is required.
export function getReference(reference: string, translation: string = 'web'): Promise<VerseData | null> {
  const normalizedReference = reference.trim().toLowerCase();
  const translationId = translation.trim().toLowerCase() || 'web';
  const key = `${translationId}:${normalizedReference}`;
  if (cache.has(key)) return Promise.resolve(cache.get(key)!);
  if (pending.has(key)) return pending.get(key)!;
  const request = (isMalayalam(translationId) ? fetchMalayalam : fetchEnglish)(normalizedReference, translationId).then(data => {
    if (!data?.reference || !data.text || !Array.isArray(data.verses) || !data.verses.length) return null;
    cache.set(key, data);
    if (cache.size > 100) cache.delete(cache.keys().next().value!);
    return data;
  }).catch(() => null).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export const getVerse = (book: string, chapter: number, verse: number, translation: string = 'web') =>
  getReference(`${book} ${chapter}:${verse}`, translation);
export const getChapter = (book: string, chapter: number, translation: string = 'web') =>
  getReference(`${book} ${chapter}`, translation);
export const getDailyVerse = (translation: string = 'web') => {
  const verses = [
    'john 3:16', 'psalm 23:1', 'philippians 4:13',
    'jeremiah 29:11', 'proverbs 3:5', 'romans 8:28',
    'matthew 11:28', 'psalm 46:1', 'isaiah 41:10',
    'joshua 1:9', 'psalm 119:105', 'john 14:6',
    'romans 12:2', 'galatians 5:22', 'ephesians 2:8',
    'hebrews 11:1', '1 corinthians 13:4', 'psalm 91:1',
    'isaiah 40:31', 'matthew 6:33', 'john 1:1',
    'psalm 46:10', 'romans 5:8', 'proverbs 31:25',
    '2 timothy 1:7', 'james 1:2', 'psalm 37:4',
    'matthew 5:16', 'colossians 3:23', 'john 15:5',
    'deuteronomy 31:6',
  ];

  const date = new Date();
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return getReference(verses[day % verses.length], translation);
};
