import { Blocks } from '../components/Blocks';
import { Page } from '../components/Frame';
import { Rich } from '../components/Rich';
import type { Doc } from '../data/types';

/** A chapter page: text on the left, the code it talks about on the right. */
export function DocPage({ doc, route }: { doc: Doc; route: string }) {
  const anchor = (i: number) => `${doc.id}-${i + 1}`;
  return (
    <Page route={route} title={doc.title} lead={<Rich>{doc.lead}</Rich>}>
      {doc.sections.length > 2 && (
        <nav className="contents" aria-label="On this page">
          <ul>
            {doc.sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#${anchor(i)}`} onClick={(e) => { e.preventDefault(); const target = document.getElementById(anchor(i)); target?.scrollIntoView(); target?.focus({ preventScroll: true }); }}>{s.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {doc.sections.map((s, i) => (
        <section key={s.title} className={s.beside ? 'section section-split' : 'section'} aria-labelledby={anchor(i)}>
          <div className="flow">
            <h2 id={anchor(i)} tabIndex={-1}>{s.title}</h2>
            <Blocks blocks={s.blocks} />
          </div>
          {s.beside && <div className="beside flow"><Blocks blocks={s.beside} /></div>}
        </section>
      ))}
    </Page>
  );
}
