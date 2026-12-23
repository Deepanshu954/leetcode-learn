import { useState, type FormEvent } from 'react';
import { Choice } from '../components/Choice';
import { GREETING, requestAsCommitted, requestWithFix, type Message } from '../lib/chat';
import { be, fe } from '../lib/source';
import { Demo, VERSIONS, type Version } from './Demo';

const TRY = ['Is a hash map useful here?', 'What about negative numbers?', 'Why is my code slow?'];

export function ChatDemo({ route }: { route: string }) {
  const [version, setVersion] = useState<Version>('committed');
  const [shown, setShown] = useState<Message[]>(GREETING);
  const [sent, setSent] = useState<{ question: string; body: Message[] } | null>(null);
  const [draft, setDraft] = useState(TRY[0]);
  const asked = shown.filter((m) => m.role === 'user').length - 1;

  const send = (e: FormEvent) => {
    e.preventDefault();
    const question = draft.trim();
    if (question.length < 2) return;
    const body = (version === 'committed' ? requestAsCommitted : requestWithFix)(shown, question);
    setSent({ question, body });
    setShown([...shown, { role: 'user', text: question }, { role: 'model', text: `(This is my answer to: “${body.at(-1)!.text}”)` }]);
    setDraft(TRY[(asked + 1) % TRY.length]);
  };
  const restart = (v: Version) => {
    setVersion(v);
    setShown(GREETING);
    setSent(null);
    setDraft(TRY[0]);
  };

  return (
    <Demo route={route} title="Read the chat request" lead="Ask something, then compare what the page shows with what the model receives. No AI is involved: the replies only say what they answer." code={[fe('components/ChatAi.jsx', 24, 38), be('controllers/solveDoubt.js', 14, 20)]} see={['/docs/tutor', '/questions/11', '/lab']}>
      <Choice label="The page" value={version} onChange={restart} options={VERSIONS} />
      <div className="demo-two">
        <div className="flow">
          <h2 className="small-title">On the page</h2>
          <ul className="chat" aria-live="polite">
            {shown.map((m, i) => <li key={i} data-role={m.role}><span className="unseen">{m.role === 'user' ? 'You: ' : 'Tutor: '}</span>{m.text}</li>)}
          </ul>
          <form className="row" onSubmit={send}>
            <input className="grow" aria-label="Your question" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className="button button-main">Send</button>
          </form>
        </div>
        <div className="flow">
          <h2 className="small-title">In the request</h2>
          {!sent && <p className="note">Send a question to see it.</p>}
          {sent && (
            <>
              <ol className="request">
                {sent.body.map((m, i) => <li key={i} data-new={version === 'fixed' && i === sent.body.length - 1}><code>{m.role}</code> {m.text}</li>)}
                {version === 'committed' && <li className="missing">Missing: {sent.question}</li>}
              </ol>
              <p className="note">Examples: <code>{version === 'committed' ? '[object Object],[object Object]' : '[{"input":"2 3","output":"5"},{"input":"10 20","output":"30"}]'}</code></p>
            </>
          )}
        </div>
      </div>
    </Demo>
  );
}
