import { useState } from 'react';
import results from '../../experiments/results.json';
import { Choice } from '../components/Choice';
import { Table } from '../components/Table';
import { poll } from '../lib/polling';
import { be } from '../lib/source';
import { Demo, VERSIONS, type Version } from './Demo';

function Track({ sentAt, end, total }: { sentAt: number[]; end: number; total: number }) {
  const x = (ms: number) => 8 + (ms / total) * 984;
  return (
    <svg className="track" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M8 34H${x(end)}`} />
      {sentAt.map((ms) => <path key={ms} d={`M${x(ms)} 8V34`} />)}
    </svg>
  );
}

export function PollingDemo({ route }: { route: string }) {
  const [busyMs, setBusy] = useState(2000);
  const [roundTripMs, setTrip] = useState(100);
  const [version, setVersion] = useState<Version>('committed');
  const run = (v: Version) => poll({ busyMs, roundTripMs, waitMs: v === 'committed' ? 0 : 1000 });
  const shown = run(version);
  const total = Math.max(run('committed').finishedAt, run('fixed').finishedAt);
  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
  return (
    <Demo route={route} title="Ask the judge" lead="The API asks the judge again and again until the result is there. Each mark is one question, and each question uses quota." code={[be('utils/problemUtility.js', 43, 47), be('utils/problemUtility.js', 64, 80)]} see={['/docs/judging', '/questions/4', '/lab']}>
      <Choice label="The wait between two questions" value={version} onChange={setVersion} options={VERSIONS} />
      <div className="row">
        <label className="slider"><span>The judge needs <output>{seconds(busyMs)}</output></span><input type="range" min={500} max={6000} step={100} value={busyMs} onChange={(e) => setBusy(Number(e.target.value))} /></label>
        <label className="slider"><span>One question takes <output>{roundTripMs} ms</output></span><input type="range" min={50} max={500} step={10} value={roundTripMs} onChange={(e) => setTrip(Number(e.target.value))} /></label>
      </div>
      <div className="flow" aria-live="polite">
        <p className="big">{shown.sentAt.length} {shown.sentAt.length === 1 ? 'question' : 'questions'}, result after {seconds(shown.finishedAt)}</p>
        <Track sentAt={shown.sentAt} end={shown.finishedAt} total={total} />
        <p>For 1,000 submissions that is {(shown.sentAt.length * 1000).toLocaleString('en')} questions. {version === 'committed' ? 'The function that should wait returns at once.' : `The real wait costs the user up to a second: the result is ${seconds(Math.max(0, shown.finishedAt - run('committed').finishedAt))} later than without it.`}</p>
      </div>
      <Table
        head={['One question takes', 'As committed', 'With the fix']}
        rows={results.asCommitted.polling.map((p, i) => [`${p.roundTripMs} ms`, String(p.statusRequests), String(results.withFixes.polling[i].statusRequests)])}
        caption="For comparison: questions counted in the running project, with a judge that needs 2 seconds."
      />
    </Demo>
  );
}
