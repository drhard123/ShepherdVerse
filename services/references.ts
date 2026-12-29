import { ALL_BOOKS } from '../constants/BibleBooks';
import { MALAYALAM_NAMES } from '../constants/malayalamBooks';
import { isMalayalam } from './translations';

export type ParsedReference = { book: string; chapter: number; verse?: number };

/** Reads "psalm 23:1", "Psalms 23:1" or "1 John 4". Returns null for anything else. */
export function parseReference(reference: string): ParsedReference | null {
  const match = reference.trim().match(/^(.+?)\s+(\d+)(?::(\d+))?$/);
  if (!match) return null;
  const name = match[1].toLowerCase();
  const book = ALL_BOOKS.find(item => item.toLowerCase() === (name === 'psalm' ? 'psalms' : name));
  return book ? { book, chapter: Number(match[2]), verse: match[3] ? Number(match[3]) : undefined } : null;
}

export const displayBook = (book: string, translation?: string) =>
  (isMalayalam(translation) && MALAYALAM_NAMES[book]) || book;

/**
 * The reference to show beside a verse. Saved verses and highlights always use the English
 * reference as their key, so that they mark the same place in every translation.
 */
export function displayReference(reference: string, translation?: string): string {
  const parsed = isMalayalam(translation) ? parseReference(reference) : null;
  if (!parsed) return reference.trim();
  return `${displayBook(parsed.book, translation)} ${parsed.chapter}${parsed.verse ? `:${parsed.verse}` : ''}`;
}
