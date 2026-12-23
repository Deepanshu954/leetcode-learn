import { useState } from 'react';
import { CLAIMS } from '../data/claims';
import { ISSUES, type Severity } from '../data/issues';
import { titleOf } from '../data/nav';
import type { Verdict } from '../data/types';
import { to } from '../lib/router';
import { excerpt, fileName, sourceUrl } from '../lib/source';
import { Choice } from './Choice';
import { Rich } from './Rich';
import { Tag } from './Tag';

const VERDICTS: Verdict[] = ['Accepted', 'Half right', 'Wrong answer', 'Not built'];
const SEVERITIES: Severity[] = ['High', 'Medium', 'Low'];

/** The README's promises, one verdict each. */
export function Claims() {
  const [only, setOnly] = useState<Verdict | 'All'>('All');
  const shown = CLAIMS.filter((c) => only === 'All' || c.verdict === only);
  return (
    <div className="flow">
      <Choice label="Show" value={only} onChange={setOnly} options={(['All', ...VERDICTS] as const).map((v) => ({ value: v, text: `${v} (${v === 'All' ? CLAIMS.length : CLAIMS.filter((c) => c.verdict === v).length})` }))} />
      <ul className="judged" aria-live="polite">
        {shown.map((c) => (
          <li key={c.claim.from}>
            <Tag>{c.verdict}</Tag>
            <div>
              <p className="judged-claim">
                <q cite={sourceUrl(c.claim)}>{excerpt(c.claim).replace(/^- /, '').trim()}</q>
              </p>
              <p><Rich>{c.found}</Rich></p>
            </div>
            <a href={sourceUrl(c.claim)} target="_blank" rel="noreferrer" aria-label={`README, line ${c.claim.from}, on GitHub`}>README, line {c.claim.from}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Everything known to be broken, filtered by how much it matters. */
export function Issues() {
  const [only, setOnly] = useState<Severity | 'All'>('All');
  const shown = ISSUES.filter((i) => only === 'All' || i.severity === only);
  return (
    <div className="flow">
      <Choice label="Show" value={only} onChange={setOnly} options={(['All', ...SEVERITIES] as const).map((s) => ({ value: s, text: `${s} (${s === 'All' ? ISSUES.length : ISSUES.filter((i) => i.severity === s).length})` }))} />
      <ul className="judged" aria-live="polite">
        {shown.map((i) => (
          <li key={i.title}>
            <Tag>{i.severity}</Tag>
            <div>
              <p className="judged-claim"><Rich>{i.title}</Rich></p>
              <p><Rich>{i.effect}</Rich>{i.see && <> See <a href={to(i.see)}>{titleOf(i.see)}</a>.</>}</p>
            </div>
            <a href={sourceUrl(i.where)} target="_blank" rel="noreferrer" aria-label={`${i.where.path}, line ${i.where.from}, on GitHub`}>{fileName(i.where.path)}, line {i.where.from}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
