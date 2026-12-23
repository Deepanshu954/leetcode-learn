import type { Verdict } from '../data/types';
import type { Severity } from '../data/issues';

const LOOK: Record<Verdict | Severity, { tone: string; sign: string }> = {
  Accepted: { tone: 'ok', sign: '✓' },
  'Half right': { tone: 'mid', sign: '½' },
  'Wrong answer': { tone: 'bad', sign: '✕' },
  'Runtime error': { tone: 'bad', sign: '!' },
  'Not built': { tone: 'none', sign: '–' },
  High: { tone: 'bad', sign: '!' },
  Medium: { tone: 'mid', sign: '•' },
  Low: { tone: 'none', sign: '·' },
};

export const isTag = (text: string): text is Verdict | Severity => Object.hasOwn(LOOK, text);

/** One word with a colour and a sign, so the colour is never the only signal. */
export function Tag({ children }: { children: Verdict | Severity }) {
  const { tone, sign } = LOOK[children];
  return (
    <span className={`tag tag-${tone}`}>
      <span aria-hidden="true">{sign}</span> {children}
    </span>
  );
}
