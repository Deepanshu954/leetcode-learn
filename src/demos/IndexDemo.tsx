import { useState } from 'react';
import { Choice } from '../components/Choice';
import { be } from '../lib/source';
import { clash, entriesOf, type Person } from '../lib/uniqueIndex';
import { Demo, VERSIONS, type Version } from './Demo';

const NAMES = ['Asha', 'Bela', 'Chen'];
const PROBLEMS = ['Two Sum', 'Reverse a List'];

export function IndexDemo({ route }: { route: string }) {
  const [version, setVersion] = useState<Version>('committed');
  const [people, setPeople] = useState<Person[]>([]);
  const [reply, setReply] = useState<{ ok: boolean; text: string } | null>(null);

  const save = (next: Person, done: string) => {
    const taken = version === 'committed' ? clash(people, next) : null;
    if (taken) {
      setReply({ ok: false, text: `E11000 duplicate key error, index: problemSolved_1, dup key: { problemSolved: ${taken === 'undefined' ? taken : `"${taken}"`} }` });
      return;
    }
    setPeople([...people.filter((p) => p.name !== next.name), next].sort((a, b) => a.name.localeCompare(b.name)));
    setReply({ ok: true, text: done });
  };
  const restart = (v: Version) => {
    setVersion(v);
    setPeople([]);
    setReply(null);
  };

  return (
    <Demo route={route} title="Break the index" lead="An empty database and three people. Sign them up, let them solve something, and watch what the index on the solved list allows." code={[be('Models/user.js', 35, 43), be('controllers/userSubmission.js', 92, 95)]} see={['/docs/database', '/questions/8', '/lab']}>
      <Choice label="The index" value={version} onChange={restart} options={VERSIONS} />
      <div className="demo-two">
        <div className="flow">
          <h2 className="small-title">People</h2>
          <ul className="people">
            {NAMES.map((name) => {
              const person = people.find((p) => p.name === name);
              return (
                <li key={name}>
                  <strong>{name}</strong>
                  {!person && <button type="button" className="button" onClick={() => save({ name, solved: [] }, `${name} is signed up.`)}>Sign up</button>}
                  {person && PROBLEMS.map((problem) => (
                    <button key={problem} type="button" className="button" disabled={person.solved.includes(problem)} onClick={() => save({ ...person, solved: [...person.solved, problem] }, `“${problem}” is on ${name}’s list.`)}>
                      {person.solved.includes(problem) ? `${problem}: solved` : `Solve ${problem}`}
                    </button>
                  ))}
                </li>
              );
            })}
          </ul>
          <button type="button" className="link" onClick={() => restart(version)}>Empty the database</button>
        </div>
        <div className="flow">
          <h2 className="small-title">{version === 'committed' ? 'Entries in the unique index' : 'No unique index. The lists:'}</h2>
          {people.length === 0 ? <p className="note">Nothing yet.</p> : (
            <ul className="entries">
              {people.flatMap((p) => entriesOf(p).map((e) => <li key={p.name + e}><code>{version === 'fixed' && e === 'undefined' ? '(empty)' : e}</code><span>{p.name}</span></li>))}
            </ul>
          )}
          <p className="answer" data-ok={reply?.ok} aria-live="polite">{reply?.text ?? 'The database is empty.'}</p>
          {version === 'committed' && reply?.ok === false && <p className="note">An empty list still has one entry, <code>undefined</code>, and no entry may belong to two people.</p>}
        </div>
      </div>
    </Demo>
  );
}
