import type { ReactNode } from 'react';
import { BlockView } from '../components/Blocks';
import { Code } from '../components/Code';
import { Page } from '../components/Frame';
import type { CodeRef } from '../lib/source';

/** Every demo: something to try, the code it follows, and where to read on. */
export function Demo({ route, title, lead, code, see, children }: { route: string; title: string; lead: string; code: CodeRef[]; see: string[]; children: ReactNode }) {
  return (
    <Page route={route} title={title} lead={lead}>
      <div className="demo">{children}</div>
      <section className="section flow">
        <h2>The code it follows</h2>
        <div className="code-row">{code.map((c) => <Code key={`${c.path}${c.from}`} of={c} />)}</div>
        <BlockView block={{ type: 'links', paths: see }} />
      </section>
    </Page>
  );
}

export type Version = 'committed' | 'fixed';
export const VERSIONS: { value: Version; text: string }[] = [
  { value: 'committed', text: 'As committed' },
  { value: 'fixed', text: 'With the suggested fix' },
];
