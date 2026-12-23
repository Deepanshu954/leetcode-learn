import { useEffect, useRef, useState } from 'react';
import { Choice } from '../components/Choice';
import { Code } from '../components/Code';
import { Page } from '../components/Frame';
import { Rich } from '../components/Rich';
import { SystemMap } from '../components/SystemMap';
import { partName, SERVICES } from '../data/parts';
import { SCENARIOS } from '../data/scenarios';
import type { Step } from '../data/types';

const PAUSE = 3200;
const way = (s: Step) => (s.from === s.to ? `Inside the ${partName(s.from) === 'API' ? 'API' : 'browser'}` : `${partName(s.from)} to ${partName(s.to)}`);

/** Eleven requests, one step at a time, on the map and in the code. */
export function RequestPage({ route }: { route: string }) {
  const [id, setId] = useState(SCENARIOS[1].id);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const scenario = SCENARIOS.find((s) => s.id === id)!;
  const { steps } = scenario;
  const step = steps[at];
  const atEnd = at === steps.length - 1;
  const current = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setAt(at + 1), PAUSE);
    return () => clearTimeout(timer);
  }, [playing, at, atEnd]);

  const jump = (to: number) => {
    setPlaying(false);
    setAt(to);
  };
  const choose = (next: string) => {
    setId(next);
    jump(0);
  };
  const options = (failing: boolean) => SCENARIOS.filter((s) => Boolean(s.down) === failing).map((s) => ({ value: s.id, text: s.title }));

  return (
    <Page route={route} title="Follow a request" lead="Choose what someone does, then go through it step by step. Every step names the lines responsible.">
      <div className="pickers">
        <Choice label="On a normal day" value={id} onChange={choose} options={options(false)} />
        <Choice label="When something is down" value={id} onChange={choose} options={options(true)} />
      </div>
      <p className="intro"><Rich>{scenario.intro}</Rich></p>
      <SystemMap label={`${scenario.title}, step ${at + 1}: ${way(step)}, ${step.label}`} services={SERVICES} active={step} playKey={`${id}-${at}`} down={scenario.down} />
      <div className="player" role="group" aria-label="Steps">
        <button type="button" className="button" disabled={at === 0} onClick={() => jump(at - 1)}>Previous step</button>
        <button type="button" className="button button-main" onClick={() => (atEnd ? (setAt(0), setPlaying(true)) : setPlaying(!playing))}>{playing ? 'Pause' : atEnd ? 'Play again' : 'Play'}</button>
        <button type="button" className="button" disabled={atEnd} onClick={() => jump(at + 1)}>Next step</button>
        <span className="player-count" aria-live="polite">Step {at + 1} of {steps.length}</span>
      </div>
      <div className="section section-split section-tight">
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i} ref={i === at ? current : undefined} className={`step step-${s.kind}`} data-current={i === at}>
              <button type="button" onClick={() => jump(i)} aria-current={i === at ? 'step' : undefined}>
                <span className="step-way">{way(s)}</span> <span>{s.label}</span>
              </button>
              {i === at && (
                <div className="flow step-body">
                  <p><Rich>{s.what}</Rich></p>
                  {s.data && <p className="step-data"><code>{s.data}</code></p>}
                </div>
              )}
            </li>
          ))}
        </ol>
        <div className="beside flow">
          {step.code ? <Code of={step.code} /> : <p className="note">No line of the project is responsible for this step. It is what Node does when an error goes unhandled.</p>}
          {atEnd && <p className="takeaway"><Rich>{scenario.takeaway}</Rich></p>}
        </div>
      </div>
    </Page>
  );
}
