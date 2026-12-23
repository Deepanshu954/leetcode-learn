import { useEffect, type ReactNode } from 'react';
import { CHAPTERS, locate } from '../data/nav';
import { useProgress } from '../lib/progress';
import { go, to } from '../lib/router';
import { useStored } from '../lib/stored';
import { Balloon } from './Balloon';

/** Chapters with their balloons. Only the chapter you are in shows its pages. */
export function Nav({ route, open, onChoose }: { route: string; open: boolean; onChoose: () => void }) {
  const { has, share } = useProgress();
  const { chapter: here } = locate(route).page;
  return (
    <nav className="nav" id="nav" data-open={open} aria-label="Chapters">
      <a className="nav-home" href={to('/')} onClick={onChoose}>Inside the LeetCode project</a>
      <ul>
        {CHAPTERS.map((chapter) => {
          const current = chapter === here;
          const single = chapter.pages.length === 1;
          return (
            <li key={chapter.id} className={`hue-${chapter.hue}`}>
              <a className="nav-chapter" href={to(chapter.pages[0].path)} aria-current={single && current ? 'page' : undefined} aria-expanded={single ? undefined : current} onClick={onChoose}>
                <Balloon hue={chapter.hue} share={share(chapter)} />
                {chapter.title}
              </a>
              {current && !single && (
                <ul className="nav-pages">
                  {chapter.pages.map((page) => (
                    <li key={page.path}>
                      <a href={to(page.path)} aria-current={page.path === route ? 'page' : undefined} data-seen={has(page.path)} onClick={onChoose}>
                        {page.title}
                        {has(page.path) && <span className="unseen"> (read)</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type Theme = 'light' | 'dark';

/** Follows the device until someone chooses; then the choice stays in this browser. */
function ThemeSwitch() {
  const [chosen, choose] = useStored<Theme | null>('theme', null);
  useEffect(() => {
    if (chosen) document.documentElement.dataset.theme = chosen;
    else delete document.documentElement.dataset.theme;
  }, [chosen]);
  const flip = () => {
    const dark = chosen ? chosen === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    choose(dark ? 'light' : 'dark');
  };
  return (
    <button type="button" className="button button-quiet" onClick={flip} aria-label="Switch between light and dark colours">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 2.8a7.2 7.2 0 0 1 0 14.4Z" fill="currentColor" /></svg>
      <span className="wide-only">Light or dark</span>
    </button>
  );
}

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.closest('[tabindex="0"]') !== null);

export function TopBar({ route, open, onMenu }: { route: string; open: boolean; onMenu: () => void }) {
  const { page, previous, next } = locate(route);
  const { chapter } = page;
  const place = chapter.pages.findIndex((p) => p.path === page.path) + 1;
  useEffect(() => {
    const turn = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return;
      if (e.key === 'ArrowRight' && next) go(next.path);
      if (e.key === 'ArrowLeft' && previous) go(previous.path);
    };
    window.addEventListener('keydown', turn);
    return () => window.removeEventListener('keydown', turn);
  }, [previous, next]);
  return (
    <div className={`topbar hue-${chapter.hue}`}>
      <button type="button" className="button narrow-only" aria-expanded={open} aria-controls="nav" onClick={onMenu}>{open ? 'Close' : 'Chapters'}</button>
      <p className="topbar-place">
        <strong>{chapter.title}</strong>
        {chapter.pages.length > 1 && <span> {place} of {chapter.pages.length}</span>}
      </p>
      <ThemeSwitch />
      <span className="topbar-turn">
        {previous && <a className="button" href={to(previous.path)} title={`${previous.title} (left arrow key)`}>Back</a>}
        {next && <a className="button" href={to(next.path)} title={`${next.title} (right arrow key)`}>Next</a>}
      </span>
    </div>
  );
}

/** Title, one-sentence summary, content, and the way on. */
export function Page({ route, title, lead, children }: { route: string; title: string; lead?: ReactNode; children: ReactNode }) {
  const { previous, next } = locate(route);
  return (
    <article className="page">
      <header className="page-head">
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </header>
      {children}
      <nav className="turn" aria-label="Previous and next page">
        {previous && <a href={to(previous.path)}><span>Back to</span>{previous.title}</a>}
        {next && <a className="turn-next" href={to(next.path)}><span>Next</span>{next.title}</a>}
      </nav>
    </article>
  );
}
