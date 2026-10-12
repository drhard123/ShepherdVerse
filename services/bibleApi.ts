import axios from 'axios';

export interface VerseData {
  reference: string;
  text: string;
  translation_id: string;
  translation_name: string;
  verses: Array<{ book_id: string; book_name: string; chapter: number; verse: number; text: string }>;
}

const cache = new Map<string, VerseData>();
const pending = new Map<string, Promise<VerseData | null>>();

// Free, public-domain World English Bible; no API key or paid AI service.
export function getReference(reference: string): Promise<VerseData | null> {
  const key = reference.trim().toLowerCase();
  if (cache.has(key)) return Promise.resolve(cache.get(key)!);
  if (pending.has(key)) return pending.get(key)!;
  const request = axios.get<VerseData>(`https://bible-api.com/${encodeURIComponent(key)}`, {
    params: { translation: 'web', single_chapter_book_matching: 'indifferent' }, timeout: 12000,
  }).then(({ data }) => {
    if (!data.reference || !data.text || !Array.isArray(data.verses) || !data.verses.length) return null;
    cache.set(key, data);
    if (cache.size > 100) cache.delete(cache.keys().next().value!);
    return data;
  }).catch(() => null).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export const getVerse = (book: string, chapter: number, verse: number) => getReference(`${book} ${chapter}:${verse}`);
export const getChapter = (book: string, chapter: number) => getReference(`${book} ${chapter}`);
export const getDailyVerse = () => {
  const verses = ['john 3:16', 'psalm 23:1', 'philippians 4:13', 'jeremiah 29:11', 'proverbs 3:5', 'romans 8:28', 'matthew 11:28', 'psalm 46:1', 'isaiah 41:10', 'joshua 1:9'];
  const date = new Date();
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return getReference(verses[day % verses.length]);
};
