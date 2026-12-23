import { titleOf } from '../data/nav';
import type { Block, Collection } from '../data/types';
import { to } from '../lib/router';
import { sourceUrl } from '../lib/source';
import { Code, Sample } from './Code';
import { Claims, Issues } from './Lists';
import { Rich } from './Rich';
import { Sequence } from './Sequence';
import { SystemMap } from './SystemMap';
import { Table } from './Table';

function Schema({ collections }: { collections: Collection[] }) {
  return (
    <div className="schema">
      {collections.map((c) => (
        <section key={c.name}>
          <h3><a href={sourceUrl(c.file)} target="_blank" rel="noreferrer">{c.name}</a></h3>
          <dl>
            {c.fields.map((f) => (
              <div key={f.name}>
                <dt><code>{f.name}</code></dt>
                <dd>{f.type}{f.note && <span>{f.note}</span>}</dd>
              </div>
            ))}
          </dl>
          <p>Indexes: {['_id', ...c.indexes].join('; ')}</p>
        </section>
      ))}
    </div>
  );
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'text':
      return <p><Rich>{block.text}</Rich></p>;
    case 'list':
      return <ul>{block.items.map((item) => <li key={item}><Rich>{item}</Rich></li>)}</ul>;
    case 'ordered':
      return <ol>{block.items.map((item) => <li key={item}><Rich>{item}</Rich></li>)}</ol>;
    case 'table':
      return <Table {...block} />;
    case 'code':
      return <Code of={block.code} caption={block.caption} />;
    case 'sample':
      return <Sample {...block} />;
    case 'sequence':
      return <Sequence {...block} />;
    case 'map':
      return <SystemMap label={block.title} services={block.services} hops={block.hops} down={block.down} />;
    case 'schema':
      return <Schema collections={block.collections} />;
    case 'links':
      return (
        <ul className="see">
          {block.paths.map((path) => <li key={path}><a href={to(path)}>{titleOf(path)}</a></li>)}
        </ul>
      );
    case 'claims':
      return <Claims />;
    case 'issues':
      return <Issues />;
  }
}

export const Blocks = ({ blocks }: { blocks: Block[] }) => blocks.map((block, i) => <BlockView key={i} block={block} />);
