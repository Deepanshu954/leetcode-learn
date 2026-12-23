import { useEffect, useRef, useState } from 'react';
import { Nav, TopBar } from './components/Frame';
import { DESIGN } from './data/design';
import { DOCS } from './data/docs';
import { locate } from './data/nav';
import { ChatDemo } from './demos/ChatDemo';
import { IndexDemo } from './demos/IndexDemo';
import { JudgeDemo } from './demos/JudgeDemo';
import { PollingDemo } from './demos/PollingDemo';
import { SignupDemo } from './demos/SignupDemo';
import { TokenDemo } from './demos/TokenDemo';
import { UploadDemo } from './demos/UploadDemo';
import { useProgress } from './lib/progress';
import { useRoute } from './lib/router';
import { BuildPage } from './pages/BuildPage';
import { ComparePage } from './pages/ComparePage';
import { DocPage } from './pages/DocPage';
import { LabPage } from './pages/LabPage';
import { OverviewPage } from './pages/OverviewPage';
import { PracticePage, QuestionPage, QuestionsPage } from './pages/QuestionPages';
import { RequestPage } from './pages/RequestPage';

const FIXED: Record<string, (props: { route: string }) => React.ReactNode> = {
  '/': OverviewPage,
  '/build/compare': ComparePage,
  '/architecture': RequestPage,
  '/lab': LabPage,
  '/demos/judge': JudgeDemo,
  '/demos/token': TokenDemo,
  '/demos/index': IndexDemo,
  '/demos/polling': PollingDemo,
  '/demos/chat': ChatDemo,
  '/demos/signup': SignupDemo,
  '/demos/upload': UploadDemo,
  '/questions': QuestionsPage,
  '/practice': PracticePage,
};

/** The page for an address from nav.ts. */
export function Screen({ route }: { route: string }) {
  const Fixed = FIXED[route];
  if (Fixed) return <Fixed route={route} />;
  const [, chapter, id] = route.split('/');
  if (chapter === 'build') return <BuildPage id={Number(id)} route={route} />;
  if (chapter === 'questions') return <QuestionPage id={Number(id)} route={route} />;
  const doc = (chapter === 'docs' ? DOCS : DESIGN).find((d) => d.id === id)!;
  return <DocPage doc={doc} route={route} />;
}

export default function App() {
  const route = locate(useRoute()).page.path; // an unknown address shows the overview
  const { page } = locate(route);
  const { open } = useProgress();
  const [menu, setMenu] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    open(route);
    document.title = route === '/' ? 'Inside the LeetCode project' : `${page.title} | Inside the LeetCode project`;
    window.scrollTo(0, 0);
    if (!first.current) main.current?.focus({ preventScroll: true });
    first.current = false;
  }, [route]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menu]);
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
      <Nav route={route} open={menu} onChoose={() => setMenu(false)} />
      {menu && <div className="veil" onClick={() => setMenu(false)} />}
      <div className="shell-main">
        <TopBar route={route} open={menu} onMenu={() => setMenu(!menu)} />
        <main ref={main} id="main" tabIndex={-1} className={`hue-${page.chapter.hue}`}><Screen key={route} route={route} /></main>
      </div>
    </div>
  );
}
