import { BUILD } from './build';
import { DESIGN } from './design';
import { DOCS } from './docs';
import { QUESTIONS } from './questions';

export type Hue = 'ink' | 'blue' | 'violet' | 'orange' | 'teal' | 'pink' | 'gold';

export interface Page {
  path: string;
  title: string;
}

export interface Chapter {
  id: string;
  title: string;
  /** One line for the overview. */
  about: string;
  hue: Hue;
  pages: Page[];
}

/** The guide in reading order. The colour of a chapter only says where you are; it never means good or bad. */
export const CHAPTERS: Chapter[] = [
  { id: 'start', title: 'Overview', about: '', hue: 'ink', pages: [{ path: '/', title: 'Overview' }] },
  { id: 'docs', title: 'How it works', about: 'Every part of the project, with the code beside the explanation.', hue: 'blue', pages: DOCS.map((d) => ({ path: `/docs/${d.id}`, title: d.title })) },
  { id: 'design', title: 'The design', about: 'What it has to do, how well, how much, and what each choice cost.', hue: 'violet', pages: DESIGN.map((d) => ({ path: `/design/${d.id}`, title: d.title })) },
  { id: 'build', title: 'Build it step by step', about: 'Start with one problem on a page. Add a part only when something is missing.', hue: 'orange', pages: [...BUILD.map((s) => ({ path: `/build/${s.id}`, title: `${s.id}. ${s.title}` })), { path: '/build/compare', title: 'Now and next' }] },
  { id: 'watch', title: 'Watch it work', about: 'Play a request step by step. Then guess what ten bugs do.', hue: 'teal', pages: [{ path: '/architecture', title: 'Follow a request' }, { path: '/lab', title: 'Bug lab' }] },
  {
    id: 'demos',
    title: 'Hands on',
    about: 'Seven small machines made from the project’s own rules.',
    hue: 'pink',
    pages: [
      { path: '/demos/judge', title: 'Be the judge' },
      { path: '/demos/token', title: 'Fake a login' },
      { path: '/demos/index', title: 'Break the index' },
      { path: '/demos/polling', title: 'Ask the judge' },
      { path: '/demos/chat', title: 'Read the chat request' },
      { path: '/demos/signup', title: 'Two password rules' },
      { path: '/demos/upload', title: 'Sign an upload' },
    ],
  },
  { id: 'explain', title: 'Explain it', about: 'Fifteen interview questions with spoken answers, and a timer.', hue: 'gold', pages: [{ path: '/questions', title: '15 questions' }, ...QUESTIONS.map((q) => ({ path: `/questions/${q.id}`, title: q.title })), { path: '/practice', title: 'Practise with a timer' }] },
];

export const PAGES = CHAPTERS.flatMap((chapter) => chapter.pages.map((page) => ({ ...page, chapter })));

/** Where a page sits in the reading order. An unknown address counts as the overview. */
export function locate(path: string) {
  const index = Math.max(0, PAGES.findIndex((p) => p.path === path));
  return { page: PAGES[index], previous: PAGES[index - 1], next: PAGES[index + 1] };
}

export function titleOf(path: string): string {
  const page = PAGES.find((p) => p.path === path);
  if (!page) throw new Error(`No page at ${path}`);
  return page.title;
}
