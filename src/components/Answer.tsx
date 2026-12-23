import type { Question } from '../data/types';
import { useMarks, type Mark } from '../lib/progress';
import { BlockView } from './Blocks';
import { Code } from './Code';
import { Rich } from './Rich';

/** The short answer first; everything else opens on request. */
export function Answer({ q }: { q: Question }) {
  return (
    <div className="flow answer-body">
      <h2>Your answer, in under a minute</h2>
      <blockquote>{q.say}</blockquote>
      <ul className="keep" aria-label="Three things to keep in mind">{q.remember.map((r) => <li key={r}>{r}</li>)}</ul>
      <BlockView block={q.visual} />
      <details>
        <summary>If they dig deeper</summary>
        <div className="flow">
          <ul>{q.deeper.map((d) => <li key={d}><Rich>{d}</Rich></li>)}</ul>
          {q.code.map((c) => <Code key={`${c.path}${c.from}`} of={c} />)}
        </div>
      </details>
      <details>
        <summary>What they may ask next</summary>
        <dl className="about">{q.followUps.map((f) => <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>)}</dl>
      </details>
      <details>
        <summary>Better not to say</summary>
        <p>{q.avoid}</p>
      </details>
    </div>
  );
}

const TEXT: Record<Mark, string> = { ready: 'I can explain this', again: 'Not yet' };

export function MarkButtons({ id }: { id: number }) {
  const [marks, setMarks] = useMarks();
  return (
    <div className="row" role="group" aria-label="How did it go?">
      {(['ready', 'again'] as const).map((m) => (
        <button key={m} type="button" className="button" aria-pressed={marks[id] === m} onClick={() => setMarks({ ...marks, [id]: m })}>{TEXT[m]}</button>
      ))}
    </div>
  );
}
