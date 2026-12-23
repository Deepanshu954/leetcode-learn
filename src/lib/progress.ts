import { CHAPTERS, PAGES, type Chapter } from '../data/nav';
import { useStored } from './stored';

/** Which pages were opened, what the reader guessed in the bug lab, and how the questions went. */
export type Mark = 'ready' | 'again';

export function useProgress() {
  const [seen, setSeen] = useStored<string[]>('pages', []);
  const has = (path: string) => seen.includes(path);
  const share = (chapter: Chapter) => chapter.pages.filter((p) => has(p.path)).length / chapter.pages.length;
  return {
    has,
    share,
    count: PAGES.filter((p) => has(p.path)).length,
    nextUnread: PAGES.find((p) => p.path !== '/' && !has(p.path)),
    open: (path: string) => {
      if (!has(path) && PAGES.some((p) => p.path === path)) setSeen([...seen, path]);
    },
    reset: () => setSeen([]),
  };
}

export const useMarks = () => useStored<Record<number, Mark>>('questions', {});
export const useGuesses = () => useStored<Record<string, number>>('guesses', {});
export const READING = CHAPTERS.slice(1);
