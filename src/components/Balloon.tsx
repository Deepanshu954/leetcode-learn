import { useId } from 'react';
import type { Hue } from '../data/nav';

const BODY = 'M30 3C46 3 57 15 57 31 57 48 42 62 30 67 18 62 3 48 3 31 3 15 14 3 30 3Z';

/**
 * In programming contests every solved problem earns a balloon. Here every chapter has one, and it
 * fills as its pages are read. `share` goes from 0 to 1.
 */
export function Balloon({ hue, share, string = false }: { hue: Hue; share: number; string?: boolean }) {
  const id = useId();
  const level = 67 - 64 * share;
  return (
    <svg className={`balloon hue-${hue}`} viewBox={string ? '0 0 60 150' : '0 0 60 76'} aria-hidden="true">
      <clipPath id={id}>
        <path d={BODY} />
      </clipPath>
      {string && <path className="balloon-string" d="M30 74C24 92 37 104 31 122 28 132 30 140 30 150" />}
      <path className="balloon-back" d={BODY} />
      <rect className="balloon-fill" x="0" y={level} width="60" height="70" clipPath={`url(#${id})`} />
      <path className="balloon-line" d={BODY} />
      <path className="balloon-knot" d="M30 67l-4.5 7h9z" />
      {share === 1 && <path className="balloon-tick" d="M19 33l8 8 15-17" />}
    </svg>
  );
}
