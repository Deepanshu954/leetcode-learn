import type { ReactNode } from 'react';
import { to } from '../lib/router';

const MARKS = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;

/** Turns `code`, **bold** and [links](/path) in a content string into elements. */
export function Rich({ children }: { children: string }): ReactNode {
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of children.matchAll(MARKS)) {
    out.push(children.slice(at, match.index));
    const [whole, code, bold, label, address] = match;
    if (code) out.push(<code key={match.index}>{code}</code>);
    else if (bold) out.push(<strong key={match.index}>{bold}</strong>);
    else if (address.startsWith('/')) out.push(<a key={match.index} href={to(address)}>{label}</a>);
    else out.push(<a key={match.index} href={address} target="_blank" rel="noreferrer">{label}</a>);
    at = match.index + whole.length;
  }
  out.push(children.slice(at));
  return out;
}
