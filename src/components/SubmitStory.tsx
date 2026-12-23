import { useEffect, useRef, useState } from 'react';
import type { Hop } from '../data/types';
import { useStillness } from '../lib/media';
import { to } from '../lib/router';
import { canRun, HIDDEN, runTests, SAMPLES } from '../lib/runner';
import { asCommitted, JUDGE_STATUS, type Outcome, type StatusId } from '../lib/verdict';
import { SERVICES } from '../data/parts';
import { Editor } from './Editor';
import { SystemMap } from './SystemMap';

const STEP_MS = 1100;

interface Ending {
  judge: StatusId;
  outcome: Outcome;
}

/** The nine steps of one submission, as the project does them today. */
function story({ judge, outcome }: Ending): (Hop & { text: string })[] {
  const good = outcome.status === 'accepted';
  return [
    { from: 'browser', to: 'api', label: 'your code', kind: 'call', text: 'The page posts your code to the API.' },
    { from: 'api', to: 'redis', label: 'logged out?', kind: 'call', text: 'The API checks who you are and that you have not logged out.' },
    { from: 'api', to: 'mongo', label: 'problem and hidden tests', kind: 'call', text: 'It loads the problem with its three hidden tests.' },
    { from: 'api', to: 'mongo', label: 'save as “pending”', kind: 'call', text: 'It saves your attempt before anything can go wrong.' },
    { from: 'api', to: 'judge', label: 'code and 3 tests', kind: 'call', text: 'Judge0 runs your program once per test, and the API keeps asking for the result.' },
    { from: 'judge', to: 'api', label: JUDGE_STATUS[judge], kind: good ? 'reply' : 'fail', text: `The judge says: ${JUDGE_STATUS[judge]}.` },
    { from: 'api', to: 'mongo', label: `save “${outcome.status}”`, kind: good ? 'call' : 'fail', text: `The API stores the word “${outcome.status}”.` },
    { from: 'api', to: 'mongo', label: 'mark as solved', kind: good ? 'call' : 'fail', text: 'It adds the problem to your solved list, without looking at the verdict.' },
    { from: 'api', to: 'browser', label: `${outcome.passed} of 3 passed`, kind: 'reply', text: good ? 'The page shows “Accepted”.' : 'The page shows a red cross, without a reason.' },
  ];
}

/** Press Submit: the program really runs, in this browser, and its request travels the map. */
export function SubmitStory() {
  const [code, setCode] = useState(SAMPLES[0].code);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(0);
  const still = useStillness();
  const steps = ending ? story(ending) : [];
  const last = steps.length - 1;
  const done = ending !== null && at === last;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!ending || at >= last) return;
    const timer = setTimeout(() => setAt(at + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [ending, at, last]);

  const submit = async () => {
    setBusy(true);
    const ids = (await runTests(code, HIDDEN)).map((r) => r.status);
    if (!alive.current) return;
    const next = { judge: ids.find((id) => id !== 3) ?? 3, outcome: asCommitted(ids) } satisfies Ending;
    setEnding(next);
    setAt(still ? story(next).length - 1 : 0);
    setBusy(false);
  };
  const change = (next: string) => {
    setCode(next);
    setEnding(null);
    setAt(0);
  };

  return (
    <section className="story" aria-label="Submit a solution">
      <div className="story-code">
        <h2>Add Two Numbers</h2>
        <p>Read two numbers, print their sum.</p>
        <Editor code={code} onChange={change} rows={8} />
        <button type="button" className="button button-main button-big" onClick={submit} disabled={busy || !canRun() || (ending !== null && !done)}>
          {busy ? 'Running your code…' : ending && !done ? 'On its way…' : ending ? 'Submit again' : 'Submit'}
        </button>
      </div>
      <div className="story-map">
        <SystemMap label={ending ? `Step ${at + 1}: ${steps[at].text}` : 'The seven parts of the project'} services={SERVICES} active={ending ? steps[at] : undefined} playKey={at} />
        <p className="story-line" aria-live="polite">{ending ? <><strong>{at + 1} of {steps.length}</strong> {steps[at].text}</> : 'Your code runs in this browser. Nothing is sent anywhere.'}</p>
        {done && ending && (
          <dl className="ending">
            <div><dt>The judge said</dt><dd>{JUDGE_STATUS[ending.judge]}</dd></div>
            <div data-odd={ending.judge !== 3}><dt>The project stored</dt><dd>“{ending.outcome.status}”</dd></div>
            <div data-odd={ending.judge !== 3}><dt>Marked as solved</dt><dd>yes</dd></div>
          </dl>
        )}
        {done && ending && (ending.judge === 3
          ? <p>All correct. Now submit one of the other programs and compare the last three boxes.</p>
          : <p>Both highlighted boxes are wrong, and both are real bugs. <a href={to('/lab')}>See why in the bug lab</a>.</p>)}
      </div>
    </section>
  );
}
