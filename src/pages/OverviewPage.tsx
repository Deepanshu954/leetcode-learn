import { useState } from 'react';
import { Balloon } from '../components/Balloon';
import { Code } from '../components/Code';
import { SubmitStory } from '../components/SubmitStory';
import { SystemMap } from '../components/SystemMap';
import { PAGES } from '../data/nav';
import { PARTS, SERVICES } from '../data/parts';
import type { Place } from '../data/types';
import { READING, useProgress } from '../lib/progress';
import { to } from '../lib/router';

const ROUTES = [
  { time: 'Ten minutes', path: '/architecture', text: 'Follow a right and a wrong answer through the system.' },
  { time: 'One hour', path: '/build/1', text: 'Build the project in eight steps, then read how judging works.' },
  { time: 'Interview tomorrow', path: '/questions', text: 'Read the fifteen questions, then practise with the timer.' },
];

function PartPanel({ id }: { id: Place }) {
  const part = PARTS[id];
  return (
    <div className="section-split section-tight" aria-live="polite">
      <div className="flow">
        <h3>{part.name}</h3>
        <dl className="about">
          <div><dt>Its job</dt><dd>{part.job}</dd></div>
          <div><dt>Why this one</dt><dd>{part.why}</dd></div>
          <div><dt>What else could do it</dt><dd>{part.instead}</dd></div>
          <div><dt>When it is down</dt><dd>{part.whenDown}</dd></div>
        </dl>
      </div>
      <div className="beside flow"><Code of={part.code} /></div>
    </div>
  );
}

export function OverviewPage() {
  const [part, setPart] = useState<Place>('api');
  const { share, has, count, nextUnread, reset } = useProgress();
  return (
    <article className="page">
      <header className="page-head">
        <h1>Press Submit. <br />What happens next?</h1>
        <p className="lead">This guide follows a solution through the LeetCode project, a practice site for coding problems: from the editor, through its API and database, to the judge and back.</p>
      </header>
      <SubmitStory />

      <section className="section flow" aria-labelledby="chapters">
        <h2 id="chapters">Six chapters, six balloons</h2>
        <p>At programming contests, every solved problem earns a balloon. Here every chapter has one, and it fills as you read. {count > 1 && <>You have opened {count} of {PAGES.length} pages.</>}</p>
        {nextUnread && <p><a className="button button-main" href={to(nextUnread.path)}>{count > 1 ? 'Continue with' : 'Start with'} {nextUnread.title}</a></p>}
        <ol className="balloons">
          {READING.map((chapter) => {
            const read = chapter.pages.filter((p) => has(p.path)).length;
            return (
              <li key={chapter.id} className={`hue-${chapter.hue}`}>
                <a href={to((chapter.pages.find((p) => !has(p.path)) ?? chapter.pages[0]).path)}>
                  <Balloon hue={chapter.hue} share={share(chapter)} string />
                  <strong>{chapter.title}</strong>
                  <span>{chapter.about}</span>
                  <small>{read} of {chapter.pages.length} read</small>
                </a>
              </li>
            );
          })}
        </ol>
        {count > 1 && <p><button type="button" className="link" onClick={reset}>Let the air out and start over</button></p>}
      </section>

      <section className="section flow" aria-labelledby="parts">
        <h2 id="parts">The seven parts</h2>
        <p>Select a part to see its job, its alternatives and its code.</p>
        <SystemMap label="The seven parts of the project" services={SERVICES} selected={part} onSelect={setPart} />
        <PartPanel id={part} />
      </section>

      <section className="section flow" aria-labelledby="time">
        <h2 id="time">How much time do you have?</h2>
        <ul className="routes">
          {ROUTES.map((r) => <li key={r.time}><a href={to(r.path)}>{r.time}</a><span>{r.text}</span></li>)}
        </ul>
      </section>
    </article>
  );
}
