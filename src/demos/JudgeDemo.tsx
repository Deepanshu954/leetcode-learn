import { useState } from 'react';
import { Editor } from '../components/Editor';
import { be } from '../lib/source';
import { canRun, EXAMPLES, HIDDEN, runTests, SAMPLES, type TestResult } from '../lib/runner';
import { asCommitted, JUDGE_STATUS, withFixes, type Outcome } from '../lib/verdict';
import { Demo } from './Demo';

function Made({ title, outcome, of }: { title: string; outcome: Outcome; of: number }) {
  return (
    <div>
      <h2 className="small-title">{title}</h2>
      <dl className="facts">
        <div><dt>Stored as</dt><dd>“{outcome.status}”</dd></div>
        <div><dt>Tests passed</dt><dd>{outcome.passed} of {of}</dd></div>
        <div><dt>Marked as solved</dt><dd>{outcome.solved ? 'yes' : 'no'}</dd></div>
      </dl>
    </div>
  );
}

export function JudgeDemo({ route }: { route: string }) {
  const [code, setCode] = useState(SAMPLES[1].code);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ submitted: boolean; results: TestResult[] } | null>(null);
  const run = async (submitted: boolean) => {
    setBusy(true);
    setDone({ submitted, results: await runTests(code, submitted ? HIDDEN : EXAMPLES) });
    setBusy(false);
  };
  const ids = done?.results.map((r) => r.status) ?? [];
  return (
    <Demo route={route} title="Be the judge" lead="Write a program that prints the sum of two numbers. It really runs, in your browser, against the same tests as in the experiments." code={[be('controllers/userSubmission.js', 57, 77), be('controllers/userSubmission.js', 92, 95)]} see={['/docs/judging', '/questions/2', '/lab']}>
      <div className="demo-two">
        <div className="flow">
          <Editor code={code} onChange={(c) => { setCode(c); setDone(null); }} />
          <div className="row">
            <button type="button" className="button" disabled={busy || !canRun()} onClick={() => run(false)}>Run the examples</button>
            <button type="button" className="button button-main" disabled={busy || !canRun()} onClick={() => run(true)}>Submit</button>
            {busy && <span role="status">Running…</span>}
          </div>
        </div>
        <div className="flow" aria-live="polite">
          {!done && <p className="note">Run uses two visible tests. Submit uses three hidden ones and stores the result.</p>}
          {done && (
            <>
              <h2 className="small-title">What the judge says</h2>
              <ul className="results">
                {done.results.map((r) => (
                  <li key={r.input} data-ok={r.status === 3}>
                    <strong>{JUDGE_STATUS[r.status]}</strong>
                    <span>Input <code>{r.input}</code>, expected <code>{r.output}</code>{r.status !== 5 && !r.error && <>, printed <code>{r.printed || 'nothing'}</code></>}</span>
                    {r.error && <span><code>{r.error}</code></span>}
                  </li>
                ))}
              </ul>
              {done.submitted ? <p className="note">In the project you would only see how many passed. Here you are the judge, so you see the hidden tests.</p> : <p className="note">Run stores nothing, so nothing can go wrong with the verdict.</p>}
            </>
          )}
        </div>
      </div>
      {done?.submitted && (
        <div className="measured">
          <Made title="As committed" outcome={asCommitted(ids)} of={ids.length} />
          <Made title="With the suggested fixes" outcome={withFixes(ids)} of={ids.length} />
        </div>
      )}
    </Demo>
  );
}
