import { flushReadingStore, SavedVerse, useReadingStore, waitForReadingStore } from './readingStore';

export type { SavedVerse } from './readingStore';

// Keep older callers on the same bookmark collection as the reader and Emotions.
export const saveBookmark = async (verse: SavedVerse): Promise<void> => {
  await waitForReadingStore();
  useReadingStore.getState().saveBookmark(verse);
  await flushReadingStore();
};

export const removeBookmark = async (reference: string): Promise<void> => {
  await waitForReadingStore();
  useReadingStore.getState().removeBookmark(reference);
  await flushReadingStore();
};

export const clearBookmarks = async (): Promise<void> => {
  await waitForReadingStore();
  useReadingStore.getState().clearBookmarks();
  await flushReadingStore();
};

export const getBookmarks = async (): Promise<SavedVerse[]> => {
  await waitForReadingStore();
  return useReadingStore.getState().bookmarks;
};

export const isBookmarked = async (reference: string): Promise<boolean> => {
  return (await getBookmarks()).some(verse => verse.reference === reference);
};
