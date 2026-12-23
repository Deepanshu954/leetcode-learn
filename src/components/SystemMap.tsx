import type { KeyboardEvent } from 'react';
import { PARTS } from '../data/parts';
import type { Hop, Kind, Place, Service } from '../data/types';
import { useStillness, useWidth } from '../lib/media';

interface Props {
  /** What the drawing shows, for people who cannot see it. */
  label: string;
  services: Service[];
  /** The one arrow being played. */
  active?: Hop;
  /** Changes when the arrow should be played again. */
  playKey?: string | number;
  /** Arrows of a still picture. */
  hops?: Hop[];
  down?: Service[];
  selected?: Place;
  onSelect?: (place: Place) => void;
}

const GLYPH: Record<Service, string> = {
  mongo: 'M4 5c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  redis: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  judge: 'M4 12l5 5L20 6',
  gemini: 'M4 4h16v12H11l-5 4v-4H4Z',
  cloudinary: 'M6 4l14 8-14 8Z',
};
const DASH: Record<Kind, string | undefined> = { call: undefined, reply: '7 6', fail: '2 6' };

function measure(width: number, services: Service[]) {
  const total = width || 880;
  const narrow = total < 620;
  const bar = narrow ? 68 : total < 800 ? 108 : 128;
  const box = narrow ? 126 : total < 800 ? 152 : 180;
  const gap = (total - 2 * bar - box) / 2;
  const row = narrow ? 52 : 66;
  const high = narrow ? 40 : 50;
  const x = { browser: 1, api: bar + gap, service: total - box - 1 };
  const y = (service: Service) => 8 + services.indexOf(service) * row;
  const middle = (service: Service) => y(service) + high / 2;
  const direct = services.includes('cloudinary');
  const bottom = 8 + (services.length - 1) * row + high;
  // The API box ends early so that the direct line to Cloudinary can pass below it.
  const apiBottom = direct ? middle('cloudinary') + 1 : bottom;
  const front = middle(services[0]);
  return { total, narrow, bar, box, gap, high, x, y, middle, bottom, apiBottom, front, under: bottom - (narrow ? 5 : 7) };
}

/** At most two lines: one above the arrow, one below. */
function wrap(label: string, room: number): string[] {
  const max = Math.floor((room - 14) / 6.9);
  if (label.length <= max) return [label];
  const cut = label.lastIndexOf(' ', max);
  return cut <= 0 ? [label] : [label.slice(0, cut), label.slice(cut + 1)];
}

/**
 * The project as two tall bars and a list: everything the browser wants goes through the API, and
 * the API has one line to each service. Only video uploads pass below it.
 */
export function SystemMap({ label, services, active, playKey, hops, down = [], selected, onSelect }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const still = useStillness();
  const m = measure(width, services);
  const idle = !active && !hops;

  /** Start, end and height of the line between two places. */
  const line = (hop: Pick<Hop, 'from' | 'to'>) => {
    const ends = [hop.from, hop.to];
    const service = ends.find((p): p is Service => p !== 'browser' && p !== 'api');
    const fromBrowser = ends.includes('browser');
    const left = fromBrowser ? m.x.browser + m.bar : m.x.api + m.bar;
    const right = service ? m.x.service : m.x.api;
    const y = service ? (service === 'cloudinary' ? (fromBrowser ? m.under : m.middle(service) - (m.narrow ? 7 : 9)) : m.middle(service)) : m.front;
    const forward = hop.from === 'browser' || (hop.from === 'api' && service !== undefined);
    return { x1: forward ? left : right, x2: forward ? right : left, y, left, right, direct: Boolean(service && fromBrowser) };
  };

  /** Words on a line: above it, and below it if one line is not enough. */
  const words = (text: string, x: number, y: number, room: number) =>
    wrap(text, room).map((part, i) => (
      <text key={i} x={x} y={i === 0 ? y - 9 : y + 19} textAnchor="middle">{part}</text>
    ));

  const arrow = (hop: Hop, key: string | number, playing: boolean) => {
    if (hop.from === hop.to) {
      // Something happens inside one place: a note beside it.
      const x = (hop.from === 'browser' ? m.x.browser : m.x.api) + m.bar + 8;
      const wide = Math.min(hop.label.length * 7 + 18, m.gap - 14);
      return (
        <g key={key} className={`hop hop-${hop.kind}`}>
          {!m.narrow && (
            <>
              <rect className="hop-note" x={x} y={m.front - 14} width={wide} height={28} rx={6} />
              <text x={x + wide / 2} y={m.front + 5} textAnchor="middle">{hop.label}</text>
            </>
          )}
        </g>
      );
    }
    const { x1, x2, y, left, right, direct } = line(hop);
    const path = `M${x1} ${y}L${x1 < x2 ? x2 - 3 : x2 + 3} ${y}`;
    const middle = direct ? (left + m.x.api) / 2 : (left + right) / 2;
    return (
      <g key={key} className={`hop hop-${hop.kind}`}>
        <path d={path} strokeDasharray={DASH[hop.kind]} markerEnd={`url(#tip-${hop.kind})`} />
        {playing && (still ? <circle cx={x2} cy={y} r={5} /> : <circle key={playKey} r={6}><animateMotion dur="0.7s" fill="freeze" path={path} calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1" /></circle>)}
        {!m.narrow && words(hop.label, middle, y, m.gap)}
      </g>
    );
  };

  const place = (id: Place, x: number, y: number, w: number, h: number) => {
    const part = PARTS[id];
    const service = id !== 'browser' && id !== 'api';
    const isDown = down.includes(id as Service);
    const isActive = active && (active.from === id || active.to === id);
    const state = `${isDown ? ' is-down' : ''}${isActive ? ' is-active' : ''}${selected === id ? ' is-selected' : ''}${onSelect ? ' is-button' : ''}`;
    const press = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      onSelect?.(id);
    };
    const button = onSelect && { role: 'button', tabIndex: 0, 'aria-pressed': selected === id, 'aria-label': `${part.name}: ${part.detail}`, onClick: () => onSelect(id), onKeyDown: press };
    const middle = y + h / 2;
    const textX = service ? x + (m.narrow ? 34 : 44) : x + w / 2;
    const anchor = service ? 'start' : 'middle';
    const second = isDown ? 'down' : service ? part.detail : id === 'api' ? 'Express' : 'React app';
    return (
      <g key={id} className={`place${state}`} {...button}>
        <rect x={x} y={y} width={w} height={h} rx={service ? 9 : 12} />
        {service && <path className="glyph" d={GLYPH[id as Service]} transform={`translate(${x + (m.narrow ? 9 : 12)} ${middle - 9}) scale(0.76)`} />}
        <text className="place-name" x={textX} y={m.narrow && !isDown ? middle + 5 : middle - 3} textAnchor={anchor}>{part.name}</text>
        {(!m.narrow || isDown) && <text className="place-detail" x={textX} y={middle + 14} textAnchor={anchor}>{second}</text>}
      </g>
    );
  };

  const height = m.bottom + 10;
  return (
    <div className="map" ref={ref}>
      <svg viewBox={`0 0 ${m.total} ${height}`} height={height} role="group" aria-label={label}>
        <defs>
          {(['call', 'reply', 'fail'] as const).map((kind) => (
            <marker key={kind} id={`tip-${kind}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path className={`tip tip-${kind}`} d="M0 0L10 5 0 10Z" />
            </marker>
          ))}
        </defs>
        <g className="wires">
          <path d={`M${m.x.browser + m.bar} ${m.front}H${m.x.api}`} />
          {services.map((s) => {
            const { left, right, y } = line({ from: 'api', to: s });
            return <path key={s} d={`M${left} ${y}H${right}`} />;
          })}
          {services.includes('cloudinary') && <path d={`M${m.x.browser + m.bar} ${m.under}H${m.x.service}`} />}
        </g>
        {idle && !m.narrow && (
          <g className="carries">
            {words(PARTS.browser.carries, m.x.browser + m.bar + m.gap / 2, m.front, m.gap)}
            {services.map((s) => {
              const { left, right, y } = line({ from: 'api', to: s });
              return <g key={s}>{words(PARTS[s].carries, (left + right) / 2, y, m.gap)}</g>;
            })}
            {services.includes('cloudinary') && words('the videos', m.x.browser + m.bar + m.gap / 2, m.under, m.gap)}
          </g>
        )}
        {hops?.map((hop, i) => arrow(hop, i, false))}
        {active && arrow(active, 'active', true)}
        {place('browser', m.x.browser, 8, m.bar, m.bottom - 8)}
        {place('api', m.x.api, 8, m.bar, m.apiBottom - 8)}
        {services.map((s) => place(s, m.x.service, m.y(s), m.box, m.high))}
      </svg>
      {m.narrow && (active || hops) && (
        <p className="map-caption">
          {(active ? [active] : hops!).map((hop, i) => (
            <span key={i}>{hop.from === hop.to ? `${PARTS[hop.from].name}: ${hop.label}` : `${PARTS[hop.from].name} to ${PARTS[hop.to].name}: ${hop.label}`}</span>
          ))}
        </p>
      )}
    </div>
  );
}
