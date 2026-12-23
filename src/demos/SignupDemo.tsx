import { useState } from 'react';
import { formRules, passes, serverRules, type Rule } from '../lib/password';
import { be, fe } from '../lib/source';
import { Demo } from './Demo';

const Rules = ({ title, rules }: { title: string; rules: Rule[] }) => (
  <div className="flow">
    <h2 className="small-title">{title}</h2>
    <ul className="checks">{rules.map((r) => <li key={r.text} data-ok={r.ok}>{r.text}<span className="unseen">{r.ok ? ': yes' : ': no'}</span></li>)}</ul>
  </div>
);

export function SignupDemo({ route }: { route: string }) {
  const [password, setPassword] = useState('password1');
  const form = formRules(password);
  const server = serverRules(password);
  const [sent, ok] = [passes(form), passes(form) && passes(server)];
  return (
    <Demo route={route} title="Two password rules" lead="A new password meets two rules, one in the page and one on the server. Find one that passes the first and fails the second. Use a made-up password; it stays on this page." code={[fe('Pages/Signup.jsx', 9, 13), be('utils/validator.js', 12, 15)]} see={['/docs/frontend', '/docs/login']}>
      <label className="field"><span>Password</span><input value={password} spellCheck={false} autoComplete="off" onChange={(e) => setPassword(e.target.value)} /></label>
      <div className="row" role="group" aria-label="Examples">
        {['short', 'password1', 'Password1', 'Password1!'].map((p) => <button key={p} type="button" className="button" aria-pressed={p === password} onClick={() => setPassword(p)}>{p}</button>)}
      </div>
      <div className="demo-two">
        <Rules title="The form asks for" rules={form} />
        <Rules title="The server asks for" rules={server} />
      </div>
      <div className="flow" aria-live="polite">
        <h2 className="small-title">What happens</h2>
        <p className="answer" data-ok={ok}>{!sent ? 'Not sent. Page: “Password is too weak”' : ok ? '201 Created. Page: the problem list' : '400  Error: Error: Week Password. Page: nothing, only an empty form'}</p>
        {sent && !ok && <p className="note">The server explains itself, spelling and all, but the page drops the message. The visitor sees the form come back empty and has to guess.</p>}
      </div>
    </Demo>
  );
}
