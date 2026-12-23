import { useEffect, useState } from 'react';
import { Answer, MarkButtons } from '../components/Answer';
import { Page } from '../components/Frame';
import { QUESTIONS } from '../data/questions';
import { useMarks, type Mark } from '../lib/progress';
import { to } from '../lib/router';

export function QuestionsPage({ route }: { route: string }) {
  const [marks] = useMarks();
  const ready = QUESTIONS.filter((q) => marks[q.id] === 'ready').length;
  return (
    <Page route={route} title="15 questions" lead={ready ? `You can explain ${ready} of ${QUESTIONS.length}. The marks stay in this browser.` : 'What an interviewer would ask about this project, from the overview to its weak spots. Mark the ones you can explain.'}>
      <ol className="questions">
        {QUESTIONS.map((q) => (
          <li key={q.id}>
            <a href={to(`/questions/${q.id}`)}>{q.title}</a>
            {marks[q.id] && <span className={`tag tag-${marks[q.id] === 'ready' ? 'ok' : 'mid'}`}>{marks[q.id] === 'ready' ? 'Can explain' : 'Not yet'}</span>}
          </li>
        ))}
      </ol>
      <p><a className="button button-main" href={to('/practice')}>Practise with a timer</a></p>
    </Page>
  );
}

export function QuestionPage({ id, route }: { id: number; route: string }) {
  const q = QUESTIONS.find((x) => x.id === id)!;
  return (
    <Page route={route} title={q.title}>
      <Answer q={q} />
      <MarkButtons id={q.id} />
    </Page>
  );
}

const SECONDS = 60;

/** A question that is not marked as ready, and not the one just seen, if there is any. */
function draw(marks: Record<number, Mark>, not?: number): number {
  const others = QUESTIONS.filter((q) => q.id !== not);
  const open = others.filter((q) => marks[q.id] !== 'ready');
  const from = open.length ? open : others;
  return from[Math.floor(Math.random() * from.length)].id;
}

export function PracticePage({ route }: { route: string }) {
  const [marks] = useMarks();
  const [id, setId] = useState(() => draw(marks));
  const [left, setLeft] = useState(SECONDS);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(false);
  const q = QUESTIONS.find((x) => x.id === id)!;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (left === 0) setRunning(false);
  }, [left]);

  const another = () => {
    setId(draw(marks, id));
    setLeft(SECONDS);
    setRunning(false);
    setOpen(false);
  };
  return (
    <Page route={route} title="Practise with a timer" lead="Read the question, start the clock and answer aloud. Then compare.">
      <section className="practice" aria-labelledby="practice-question">
        <h2 id="practice-question">{q.title}</h2>
        <div className="clock" role="timer" aria-label={`${left} seconds left`} data-low={left <= 10}>
          <span style={{ width: `${(left / SECONDS) * 100}%` }} />
          <strong>{left} s</strong>
        </div>
        <div className="row">
          <button type="button" className="button button-main" disabled={left === 0 || open} onClick={() => setRunning(!running)}>{running ? 'Pause' : left === SECONDS ? 'Start the clock' : 'Go on'}</button>
          <button type="button" className="button" disabled={open} onClick={() => { setRunning(false); setOpen(true); }}>Show the answer</button>
          <button type="button" className="button" onClick={another}>Another question</button>
        </div>
      </section>
      {open && (
        <section className="flow" aria-label="Answer">
          <Answer q={q} />
          <MarkButtons id={q.id} />
        </section>
      )}
    </Page>
  );
}
