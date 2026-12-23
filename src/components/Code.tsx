import type { Fix } from '../data/fixes';
import { highlight } from '../lib/highlight';
import { excerpt, fileName, lineLabel, sourceUrl, type CodeRef } from '../lib/source';
import { Rich } from './Rich';

function Lines({ code, from, sign, tone }: { code: string; from?: number; sign?: string; tone?: 'old' | 'new' }) {
  return highlight(code).map((tokens, i) => (
    <span className={tone ? `line line-${tone}` : 'line'} key={i}>
      <span className="line-number" aria-hidden="true">{sign ?? from! + i}</span>
      <span className="line-text">
        {tokens.map((t, j) => (t.kind === 'plain' ? t.text : <span key={j} className={`code-${t.kind}`}>{t.text}</span>))}
        {'\n'}
      </span>
    </span>
  ));
}

function Origin({ of }: { of: CodeRef }) {
  return (
    <span className="code-origin">
      <strong title={of.path}>{fileName(of.path)}</strong>
      <a href={sourceUrl(of)} target="_blank" rel="noreferrer" aria-label={`${of.path}, ${lineLabel(of)}, on GitHub`}>{lineLabel(of)}</a>
    </span>
  );
}

/** Lines of the project, exactly as they are, with their real line numbers. */
export function Code({ of, caption }: { of: CodeRef; caption?: string }) {
  return (
    <figure className="code" data-path={of.path} data-from={of.from} data-to={of.to}>
      <Origin of={of} />
      <pre tabIndex={0}><code><Lines code={excerpt(of)} from={of.from} /></code></pre>
      {caption && <figcaption><Rich>{caption}</Rich></figcaption>}
    </figure>
  );
}

/** A suggested change: the lines in the project, and what would replace them. */
export function FixView({ fix }: { fix: Fix }) {
  return (
    <div className="fix">
      {fix.edits.map((edit) => (
        <figure className="code" key={`${edit.path}${edit.from}`}>
          <Origin of={edit} />
          <pre tabIndex={0}>
            <code>
              <Lines code={excerpt(edit)} sign="−" tone="old" />
              <Lines code={edit.with} sign="+" tone="new" />
            </code>
          </pre>
        </figure>
      ))}
    </div>
  );
}

/** Text that is not a file in the project: a command, a reply, stored data. */
export function Sample({ title, text }: { title: string; text: string }) {
  return (
    <figure className="code sample">
      <span className="code-origin"><strong><Rich>{title}</Rich></strong></span>
      <pre tabIndex={0}><code>{text}</code></pre>
    </figure>
  );
}
