import { useState } from 'react';
import { Choice } from '../components/Choice';
import { be } from '../lib/source';
import { check, forge, LIFETIME_SECONDS, sign } from '../lib/token';
import { Demo } from './Demo';

const KEY = 'a-made-up-key-for-this-page';
const START = 1_767_225_600; // 1 January 2026
const PEOPLE = { asha: { _id: '64a1', emailId: 'asha@example.com', role: 'user' }, ravi: { _id: '64b2', emailId: 'ravi@example.com', role: 'admin' } } as const;
type Who = keyof typeof PEOPLE;

const login = (who: Who, minutes: number) => sign({ ...PEOPLE[who], iat: START + minutes * 60, exp: START + minutes * 60 + LIFETIME_SECONDS }, KEY);
const accountsAtStart: Record<string, 'user' | 'admin' | undefined> = { '64a1': 'user', '64b2': 'admin' };

export function TokenDemo({ route }: { route: string }) {
  const [who, setWho] = useState<Who>('asha');
  const [minutes, setMinutes] = useState(0);
  const [token, setToken] = useState(() => login('asha', 0));
  const [accounts, setAccounts] = useState(accountsAtStart);
  const [loggedOut, setLoggedOut] = useState<Record<string, number>>({});
  const [target, setTarget] = useState<'user' | 'admin'>('user');

  const now = START + minutes * 60;
  const [head, body, signature] = token.split('.');
  const payload = JSON.parse(atob(body.replaceAll('-', '+').replaceAll('_', '/')));
  const checks = check(token, { key: KEY, now, accounts, loggedOut }, target);
  const failed = checks.find((c) => !c.ok);
  const { _id: id } = PEOPLE[who];
  const start = (next: Who) => {
    setWho(next);
    setMinutes(0);
    setToken(login(next, 0));
    setAccounts(accountsAtStart);
    setLoggedOut({});
  };

  return (
    <Demo route={route} title="Fake a login" lead="A real signed token, made with a made-up key. Try to become an admin, or to come back after logging out." code={[be('controllers/userAuthent.js', 59, 64), be('middleware/adminMiddleware.js', 7, 32)]} see={['/docs/login', '/questions/6', '/questions/7']}>
      <div className="row">
        <Choice label="Signed in as" value={who} onChange={start} options={[{ value: 'asha', text: 'Asha, a user' }, { value: 'ravi', text: 'Ravi, an admin' }]} />
        <Choice label="Send a request to" value={target} onChange={setTarget} options={[{ value: 'user', text: 'open a problem' }, { value: 'admin', text: 'delete a problem' }]} />
      </div>
      <div className="demo-two">
        <div className="flow">
          <h2 className="small-title">The token</h2>
          <p className="token"><span data-part="head">{head}</span>.<span data-part="body">{body}</span>.<span data-part="signature">{signature}</span></p>
          <p className="note">First the method, then the content, then the signature. The middle part is not secret; it says:</p>
          <pre className="plain" tabIndex={0}>{JSON.stringify(payload, null, 2)}</pre>
        </div>
        <div className="flow">
          <h2 className="small-title">What the guard checks</h2>
          <ol className="checks" aria-live="polite">
            {checks.map((c) => <li key={c.name} data-ok={c.ok}>{c.name}<span className="unseen">{c.ok ? ': yes' : ': no'}</span></li>)}
          </ol>
          <p className="answer" data-ok={!failed}>{failed ? `401  Error: ${failed.error}` : target === 'admin' ? '200  Successfully Deleted' : '200  the problem'}</p>
        </div>
      </div>
      <div className="flow">
        <h2 className="small-title">Try to get around it</h2>
        <div className="row">
          <button type="button" className="button" disabled={payload.role === 'admin'} onClick={() => setToken(forge(token, { role: 'admin' }))}>Write “admin” into the token</button>
          <button type="button" className="button" disabled={loggedOut[token] !== undefined} onClick={() => setLoggedOut({ ...loggedOut, [token]: payload.exp })}>Log out, but keep a copy</button>
          <button type="button" className="button" disabled={accounts[id] !== 'admin'} onClick={() => setAccounts({ ...accounts, [id]: 'user' })}>Take the admin role away in the database</button>
          <button type="button" className="button" disabled={accounts[id] === undefined} onClick={() => setAccounts({ ...accounts, [id]: undefined })}>Delete the account</button>
          <button type="button" className="button" onClick={() => { setMinutes(minutes); setToken(sign({ ...PEOPLE[who], role: accounts[id] ?? 'user', iat: now, exp: now + LIFETIME_SECONDS }, KEY)); }} disabled={accounts[id] === undefined}>Log in again</button>
        </div>
        <label className="slider">
          <span>Minutes since the first login: <output>{minutes}</output></span>
          <input type="range" min={0} max={70} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
        </label>
        {accounts[id] === 'user' && who === 'ravi' && payload.role === 'admin' && target === 'admin' && !failed && <p className="takeaway">Ravi is no longer an admin, and still gets in. The guard read the role from the token, and the token was written before.</p>}
      </div>
    </Demo>
  );
}
