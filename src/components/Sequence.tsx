import type { Lane, Message } from '../data/types';
import { useWidth } from '../lib/media';

const ROW = 46;
const HEAD = 40;

/** Who sends what to whom, top to bottom. On narrow screens it becomes a numbered list. */
export function Sequence({ title, lanes, messages }: { title: string; lanes: Lane[]; messages: Message[] }) {
  const [ref, measured] = useWidth<HTMLElement>();
  const width = measured || 900;
  const name = (id: string) => lanes.find((l) => l.id === id)!.name;
  const asList = width < Math.max(560, lanes.length * 128);
  const step = Math.min(230, width / lanes.length);
  const total = step * lanes.length;
  const x = (id: string) => step * (lanes.findIndex((l) => l.id === id) + 0.5);
  const height = HEAD + messages.length * ROW + 14;

  const list = (
    <ol className={asList ? 'messages' : 'unseen'}>
      {messages.map((m, i) => (
        <li key={i} className={`message-${m.kind}`}>
          <span className="message-way">{m.from === m.to ? `${name(m.from)}, inside` : `${name(m.from)} to ${name(m.to)}`}</span> {m.text}
        </li>
      ))}
    </ol>
  );

  return (
    <figure className="sequence" ref={ref}>
      <figcaption>{title}</figcaption>
      {list}
      {!asList && (
        <svg viewBox={`0 0 ${total} ${height}`} width={total} height={height} aria-hidden="true">
          <defs>
            {(['call', 'reply', 'fail'] as const).map((kind) => (
              <marker key={kind} id={`end-${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                <path className={`tip tip-${kind}`} d="M0 0L10 5 0 10Z" />
              </marker>
            ))}
          </defs>
          {lanes.map((l) => (
            <g key={l.id} className="lane">
              <path d={`M${x(l.id)} ${HEAD - 6}V${height}`} />
              <text x={x(l.id)} y={20} textAnchor="middle">{l.name}</text>
            </g>
          ))}
          {messages.map((m, i) => {
            const y = HEAD + (i + 0.75) * ROW;
            const from = x(m.from);
            const target = x(m.to);
            const inside = m.from === m.to;
            const half = (m.text.length * 6.9) / 2;
            const centre = Math.min(total - half - 4, Math.max(half + 4, (from + target) / 2));
            return (
              <g key={i} className={`hop hop-${m.kind}`}>
                {inside ? <circle cx={from} cy={y - 4} r={5} className="dot" /> : <path d={`M${from} ${y}H${target + (target > from ? -2 : 2)}`} strokeDasharray={m.kind === 'reply' ? '7 6' : m.kind === 'fail' ? '2 6' : undefined} markerEnd={`url(#end-${m.kind})`} />}
                <text x={inside ? from + 14 : centre} y={inside ? y : y - 8} textAnchor={inside ? 'start' : 'middle'}>{m.text}</text>
              </g>
            );
          })}
        </svg>
      )}
    </figure>
  );
}
